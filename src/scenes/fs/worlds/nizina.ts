// @ts-nocheck
// Мир «Топ-5 самых низких точек суши» (06.12, копия ozera): плато со срезом спереди, синий пунктир «уровень моря» (y=0),
// пять впадин в ряд (глубина 1:20 — 1 ед. = 20 м, ширина условная). Каттара — солончак и джип, Турфан — виноградники
// и красные горы, Ассаль — бирюзовая вода и соль, Мёртвое море — вода и белый «след ванны», Денман — каньон подо льдом,
// самолёт с радаром. Мерная лента — от уровня моря вниз.
import * as THREE from 'three';
import {makeKit, cutFace, hills, rnd, sm, lerp, hash3, vnoise} from '../kit';

const K = 1 / 20, ZB = -4;
export const PLACES = [
  {key: 'q5', x: -40, W: 8, d: 133 * K},                                                   // Каттара
  {key: 'q4', x: -20, W: 8, d: 154 * K},                                                   // Турфан
  {key: 'q3', x: 0, W: 8, d: 195 * K, wl: -155 * K, top: '#6fd6cf', bot: '#2c8f9a'},        // Ассаль (гладь −155, дно ≈ −195)
  {key: 'q2', x: 20, W: 9, d: 730 * K, wl: -430 * K, top: '#5fb4c4', bot: '#1d4f6e'},       // Мёртвое море (берег ≈ −430, дно ≈ −730)
  {key: 'q1', x: 46, W: 11, d: 3500 * K, v: true},                                          // каньон Денмана
];
const prof = (u) => (u < 0.3 ? 1 : u > 1 ? 0 : 1 - ((u - 0.3) / 0.7) ** 2);
const profV = (u) => (u > 1 ? 0 : u < 0.22 ? 1 : (1 - (u - 0.22) / 0.78) ** 0.75);
const zf = (z) => Math.min(1, Math.max(0, (z + 38) / 5));
export function S(x, z) {
  let h = 1.0 + (0.22 * Math.sin(x * 0.19 + z * 0.15) + 0.22 * vnoise(x * 0.13, 1, z * 0.13)) * sm(-z / 1.5);
  for (const g of PLACES) { const u = Math.abs(x - g.x) / g.W, p = g.v ? profV(u) : prof(u); h = h * (1 - p) - g.d * p * zf(z) + 1.0 * p * (1 - zf(z)); }
  return h;
}
const LV = [null, 0.3, -2, -8, -20, -45, -90, -140, -205];
const LAYERS = ['sandTop', 'soil', 'sandst', 'lime', 'rock', 'granite', 'deep', 'deeper'];
const COL = {sandTop: '#e3c48e', soil: '#a7744e', sandst: '#d2a06a', lime: '#d8c9a2', rock: '#a08e84', granite: '#9a8a86', deep: '#877b8a', deeper: '#736c84'};
const bound = (k, x) => (k === 0 ? S(x, 0) : Math.min(S(x, 0), LV[k]));
const P5 = PLACES[0], P4 = PLACES[1], P3 = PLACES[2], P2 = PLACES[3], P1 = PLACES[4];
export const T = Object.fromEntries([
  ...PLACES.map((g) => [g.key, [g.x + g.W * 0.22, g.wl ?? -g.d, 0.2]]),
  ['sea', [-30, 0, 0.3]], ['jeep', [P5.x + 1.5, -P5.d + 0.6, -7]], ['vine', [P4.x, -P4.d + 0.6, -5]], ['flame', [P4.x - 4, 4, -40]],
  ['salt3', [P3.x - 5.2, P3.wl + 0.4, -4]], ['ring', [P2.x - 6.9, P2.wl + 0.5, -2]], ['plane', [P1.x, 13, -6]], ['ice', [P1.x - 6, -20, 0.1]],
  ['bottom', [P1.x + 1.2, -P1.d + 0.5, 0.6]],
]);
export const CAMS = {
  ov: {pos: [9, -66, 280], look: [9, -78, -10], fov: 40},
  ov2: {pos: [7, -64, 262], look: [7, -78, -10], fov: 40},
  h0: {pos: [53, 12, 68], look: [46, -7, -8], fov: 40},
  q5: {pos: [-36, 5, 46], look: [-40, -8, -6], fov: 40},
  q4: {pos: [-16, 5, 46], look: [-20, -9, -6], fov: 40},
  q3: {pos: [4, 5, 46], look: [0, -10, -6], fov: 40},
  q2: {pos: [25, 0, 74], look: [20, -21, -6], fov: 40},
  d1a: {pos: [51, 9, 62], look: [46, -9, -8], fov: 40},
  d1b: {pos: [51, -150, 62], look: [46, -166, -4], fov: 40},
  fin: {pos: [12, -62, 290], look: [12, -80, -10], fov: 40},
  cover: {pos: [10, -66, 275], look: [10, -80, -10], fov: 40},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 240; scene.fog.far = 640; }
  const Kt = makeKit(scene, {...COL, hillMid: '#dcbf8e', hillFar: '#c8b2a0', leaf: '#5f9e48', leaf2: '#86c25c', vine: '#6aa84a', post: '#8a6a4c',
    jeep: '#e8dcc0', saltW: '#f6f2ea', flame: '#c45a3a', ochre: '#c9955e', basalt: '#4a4650', plane: '#d84a3a', seaLine: '#2f7fd0', tapeY: '#ffd23a'});
  const {add, box, cyl, blob, cloud} = Kt;
  const X0 = -66, X1 = 84, Z0 = -46, DX = 0.5;
  cutFace(Kt, LAYERS, bound, X0, X1, [], 0, DX);
  const saltBand = (x, y) => (Math.abs(x - P3.x) < P3.W + 1 && y > P3.wl - 0.15 && y < P3.wl + 0.7) || (Math.abs(x - P2.x) < P2.W + 1 && y > P2.wl - 0.6 && y < P2.wl + 1.3) || (Math.abs(x - P5.x) < 2.6 && y < -P5.d + 0.3);
  const layerCol = (x, y) => { if (saltBand(x, y)) return '#efe9dc'; for (let k = LV.length - 2; k >= 1; k--) if (y < LV[k]) return COL[LAYERS[k]]; return COL.sandTop; };
  {
    const xs = [], zs = []; for (let x = X0; x <= X1 + 1e-6; x += DX) xs.push(x); for (let z = 0; z >= Z0 - 1e-6; z -= z > -6 ? 0.5 : 1.0) zs.push(z);
    const P = [], I = [], C = [], c = new THREE.Color();
    for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) {
      const x = xs[i], z = zs[j] + (j > 0 && j < zs.length - 1 ? (hash3(i, j, 2) - 0.5) * 0.2 : 0), y = S(x, z);
      P.push(x, y, z); c.set(layerCol(x, y + (j > 0 ? (hash3(i, j, 5) - 0.5) * 0.3 : 0))); C.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + 1, cc = a + xs.length, d = cc + 1; I.push(a, b, cc, b, d, cc); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    const ng = g.toNonIndexed(); ng.computeVertexNormals();
    const m = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1})); m.receiveShadow = true; scene.add(m);
  }
  hills(Kt, 'hillMid', Z0 + 0.5, -95, (x, z) => S(x, Z0) * (1 - sm((-z + Z0) / 10)) + 10 * sm((-z + Z0) / 30) * (0.55 + 0.45 * Math.sin(x * 0.06 + 0.8)) + vnoise(x * 0.12, 0, z * 0.12), 2);
  hills(Kt, 'hillFar', -92, -190, (x, z) => 8 + 28 * sm((-z - 92) / 70) * (0.5 + 0.5 * Math.sin(x * 0.04 + 2.5)) + 3 * vnoise(x * 0.06, 3, z * 0.06), 6);
  // камни на срезе
  { const r = rnd(3); for (let i = 0, n = 0; i < 900 && n < 90; i++) { const x = lerp(X0 + 2, X1 - 2, r()), y = lerp(-195, -2, r()), rr = 0.3 + r() * 0.6 * (y < -40 ? 2 : 1); if (y > S(x, 0) - rr - 0.4) continue; add(blob(rr, n, 0.25, 1.3, 1.3, 0.8, 0.5), 'stone', x, y, 0.03, {cast: false, rot: [0, 0, r() * 3]}); n++; } }

  // уровень моря: синий пунктир по всему срезу
  { const dg = new THREE.PlaneGeometry(1.3, 0.3), mm = new THREE.MeshBasicMaterial({color: '#2f7fd0'});
    for (let x = X0 + 0.5; x < X1 - 0.5; x += 2.1) { const m = new THREE.Mesh(dg, mm); m.position.set(x, 0, 0.42); m.renderOrder = 8; scene.add(m); } }

  // вода Ассаля и Мёртвого моря (как в ozera): срез + гладь
  const waters = {};
  for (const g of [P3, P2]) {
    const ct = new THREE.Color(g.top), cb = new THREE.Color(g.bot);
    const front = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: 0.88, depthWrite: false}));
    front.renderOrder = 6; scene.add(front);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), Kt.M('water', {water: 1, opacity: 0.9, smooth: true})); top.geometry.rotateX(-Math.PI / 2); top.renderOrder = 5; scene.add(top);
    let last = -1e9;
    const setLevel = (y) => {
      if (Math.abs(y - last) < 1e-4) return; last = y;
      const P = [], C = [], c = new THREE.Color();
      for (let x1 = g.x - g.W - 0.5; x1 < g.x + g.W + 0.5; x1 += 0.25) {
        const x2 = x1 + 0.25, b1 = S(x1, 0), b2 = S(x2, 0);
        if (b1 >= y && b2 >= y) continue;
        const qb1 = Math.min(b1, y), qb2 = Math.min(b2, y);
        const col = (yy) => c.copy(cb).lerp(ct, Math.max(0, Math.min(1, (yy + g.d) / (g.d + g.wl))));
        for (const [xx, yy] of [[x1, qb1], [x2, qb2], [x2, y], [x1, qb1], [x2, y], [x1, y]]) { P.push(xx, yy, 0); col(yy); C.push(c.r, c.g, c.b); }
      }
      front.geometry.dispose(); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); front.geometry = geo;
      let xa = g.x, xb = g.x; while (S(xa - 0.1, 0) < y && xa > g.x - g.W - 1) xa -= 0.1; while (S(xb + 0.1, 0) < y && xb < g.x + g.W + 1) xb += 0.1;
      top.scale.set(Math.max(0.01, xb - xa + 0.6), 1, 36); top.position.set((xa + xb) / 2, y, -18.05);
    };
    waters[g.key] = {g, front, top, setLevel};
  }

  // мерные ленты: от уровня моря вниз (до берега у водоёмов, до дна у сухих впадин и каньона)
  const tapes = {};
  for (const g of PLACES) {
    const w = g.v ? 0.75 : 0.3, tg = new THREE.PlaneGeometry(w, 1); tg.translate(0, -0.5, 0);
    const tape = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({color: '#ffd23a'})); tape.position.set(g.v ? g.x + 1.2 : g.x + g.W * 0.22, 0, g.v ? 0.5 : -1.2); tape.renderOrder = 9; scene.add(tape);
    tapes[g.key] = {tape, len: -(g.wl ?? -g.d)};
  }

  // Каттара: белый солончак на дне, джип вязнет; дюны на плато
  { const r = rnd(11); for (let i = 0; i < 9; i++) { const x = P5.x + lerp(-2.2, 2.2, r()), z = lerp(-3, -30, r()); cyl(0.6 + r() * 0.8, 0.7 + r() * 0.8, 0.08, 'saltW', x, -P5.d + 0.06, z, {seg: 9, cast: false}); }
    for (let i = 0; i < 7; i++) { const x = P5.x + lerp(-16, 16, r()), z = lerp(-8, -34, r()); if (Math.abs(x - P5.x) < P5.W + 1.5) continue; add(blob(1.6 + r() * 1.4, i + 60, 0.15, 1.1, 1.6, 0.42, 1.1), 'sand', x, S(x, z) - 0.25, z, {cast: false}); } }
  const jeep = new THREE.Group(); scene.add(jeep);
  { box(2.4, 0.7, 1.15, 'jeep', 0, 0.55, 0, {parent: jeep, r: 0.12}); box(1.3, 0.55, 1.05, 'glassDark', -0.25, 1.15, 0, {parent: jeep, r: 0.1}); box(1.25, 0.1, 1.1, 'jeep', -0.25, 1.46, 0, {parent: jeep, r: 0.04});
    for (const [dx, dz] of [[-0.8, -0.6], [0.8, -0.6], [-0.8, 0.6], [0.8, 0.6]]) cyl(0.34, 0.34, 0.26, 'tyre', dx, 0.34, dz, {parent: jeep, rot: [Math.PI / 2, 0, 0], seg: 12});
    jeep.position.set(P5.x + 1.2, -P5.d + 0.03, -7); jeep.rotation.y = 0.5; jeep.scale.setScalar(1.6); }

  // Турфан: ряды винограда растут, красные Огненные горы за впадиной
  const vines = new THREE.Group(); vines.position.set(0, -P4.d + 0.02, 0); scene.add(vines);
  for (const dx of [-1.9, -0.65, 0.65, 1.9]) for (let z = -3; z > -32; z -= 4.2) {
    box(0.5, 0.9, 3.6, 'vine', P4.x + dx, 0.55, z, {parent: vines, r: 0.12}); cyl(0.06, 0.06, 1.1, 'post', P4.x + dx, 0.55, z + 1.85, {parent: vines, seg: 5});
  }
  { const r = rnd(21); for (let i = 0; i < 9; i++) { const x = P4.x + lerp(-13, 9, i / 8) + r(), z = -47 - r() * 6; add(blob(4 + r() * 2.5, i + 80, 0.22, 1.4, 1.3, 0.55, 0.8), 'flame', x, S(x, -46) + 0.5, z, {cast: false}); } }

  // Ассаль: чёрные базальтовые камни на берегу; Мёртвое море: охристые горы и соляные «грибы»
  { const r = rnd(31); for (let i = 0, n = 0; i < 60 && n < 10; i++) { const x = P3.x + lerp(-14, 14, r()), z = lerp(-4, -30, r()); if (Math.abs(x - P3.x) < P3.W + 0.8) continue; add(blob(0.5 + r() * 0.6, n + 90, 0.3, 1.4, 1.2, 0.7, 1), 'basalt', x, S(x, z) + 0.1, z, {}); n++; } }
  { const r = rnd(41); for (let i = 0; i < 8; i++) { const x = P2.x + lerp(-14, 14, i / 7), z = -48 - r() * 5; add(blob(4.5 + r() * 2.5, i + 120, 0.22, 1.3, 1.2, 0.6, 0.9), 'ochre', x, S(x, -46) + 0.5, z, {cast: false}); } }
  { // соляные столбы на кромке воды
    let xs = P2.x - P2.W; while (S(xs + 0.05, -6) > P2.wl + 0.45 && xs < P2.x) xs += 0.05;
    for (const [dx, z] of [[0, -6], [0.25, -11], [-0.1, -16]]) { const x = xs + dx; const y = S(x, z); add(blob(0.55, z, 0.2, 1.3, 1, 1.5, 1), 'saltW', x, y + 0.6, z, {}); add(blob(0.75, z + 3, 0.2, 1.3, 1.2, 0.5, 1.2), 'saltW', x, y + 1.45, z, {}); }
  }

  // Денман: ледяной щит над каньоном (не в масштабе), лёд в каньоне на срезе (полупрозрачный по радару)
  const IX0 = P1.x - 17, IX1 = 80;
  box(IX1 - IX0, 3.2, 46.3, 'ice', (IX0 + IX1) / 2, 2.6, -22.85, {r: 0.3});
  box(IX1 - IX0 + 0.3, 0.45, 46.5, 'snow', (IX0 + IX1) / 2, 4.3, -22.85, {r: 0.2});
  { const r = rnd(51); for (let i = 0; i < 6; i++) { const x = lerp(IX0 + 4, IX1 - 2, i / 5), z = -52 - r() * 6; add(blob(5 + r() * 3, i + 150, 0.2, 1.3, 1.2, 0.75, 1), 'snow', x, 3, z, {cast: false}); } }
  const iceFront = (() => {
    const P = [], C = [], c = new THREE.Color(), ct = new THREE.Color('#b9dcf0'), cb = new THREE.Color('#4f7fb8');
    for (let x1 = P1.x - P1.W - 0.5; x1 < P1.x + P1.W + 0.5; x1 += 0.25) {
      const x2 = x1 + 0.25, b1 = S(x1, 0), b2 = S(x2, 0), y = 1.0;
      if (b1 >= y && b2 >= y) continue;
      const qb1 = Math.min(b1, y), qb2 = Math.min(b2, y);
      for (const [xx, yy] of [[x1, qb1], [x2, qb2], [x2, y], [x1, qb1], [x2, y], [x1, y]]) { P.push(xx, yy, 0); c.copy(cb).lerp(ct, Math.max(0, Math.min(1, (yy + P1.d) / P1.d))); C.push(c.r, c.g, c.b); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: 0.86, depthWrite: false})); m.renderOrder = 6; scene.add(m); return m;
  })();
  // самолёт-разведчик с радаром
  const plane = new THREE.Group(); scene.add(plane);
  { cyl(0.28, 0.2, 3.0, 'plane', 0, 0, 0, {parent: plane, rot: [0, 0, Math.PI / 2], seg: 10}); box(0.5, 0.08, 3.6, 'white', 0.15, 0.05, 0, {parent: plane, r: 0.03});
    box(0.4, 0.06, 1.3, 'white', -1.3, 0.1, 0, {parent: plane, r: 0.02}); box(0.4, 0.7, 0.08, 'plane', -1.35, 0.4, 0, {parent: plane, r: 0.02}); }
  plane.position.set(P1.x - 10, 12, -6); plane.scale.setScalar(1.6);
  const rings = [];
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(1, 1.06, 48, 1, Math.PI + 0.5, Math.PI - 1.0), new THREE.MeshBasicMaterial({color: '#ff6a4a', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide})); m.position.z = 0.6; m.renderOrder = 10; scene.add(m); rings.push(m); }

  sky.position.z = 150; // купол неба R=400 ближе к дальним камерам (иначе за far=600 — чёрное небо); облака компенсируют
  const clouds = [cloud(sky, -30, 26, -220, 3.0, 51), cloud(sky, 8, 30, -230, 3.5, 52), cloud(sky, 40, 24, -210, 2.6, 53), cloud(sky, 70, 32, -240, 4.0, 54)];

  // q: q5..q1 — лента 0..1; jeep 0..1 вязнет; vine 0..1 растёт; w3, w2 — наполнение 0..1; drop 0..1 — Мёртвое море мелеет;
  // radar 0..1 — пролёт самолёта, лёд становится прозрачным; plane 0/1 — видимость самолёта
  const animate = (q) => {
    const t = q.t;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    for (const key in tapes) { const L = tapes[key], p = sm(q[key] ?? 0); L.tape.visible = p > 0.004; L.tape.scale.y = Math.max(0.001, L.len * p); }
    { const p = sm(q.jeep ?? 0); jeep.position.y = -P5.d + 0.03 - 0.45 * p; jeep.rotation.z = 0.08 * p; }
    { const p = q.vine ?? 0; vines.children.forEach((m, i) => { const k = sm(p * 1.6 - (i % 16) / 16 * 0.6); m.visible = k > 0.01; m.scale.y = Math.max(0.01, k); }); }
    for (const g of [P3, P2]) {
      const W = waters[g.key], f = sm(q['w' + g.key[1]] ?? 0); let y = lerp(-g.d + 0.2, g.wl, f);
      if (g === P2) y -= 0.9 * sm(q.drop ?? 0);
      W.setLevel(y); W.front.visible = W.top.visible = f > 0.003;
    }
    const rd = q.radar ?? 0;
    iceFront.material.opacity = lerp(0.86, 0.34, sm((rd - 0.35) / 0.5));
    const fly = q.fly ?? 0; plane.visible = (q.plane ?? 0) > 0.5; plane.position.x = P1.x - 12 + 24 * fly;
    rings.forEach((m, i) => { const ph = (((fly * 3.2 + i / 3) % 1) + 1) % 1, on = plane.visible && fly > 0.05 && fly < 0.95; m.visible = on; const s = 1 + ph * 30; m.scale.set(s, s, 1); m.position.set(plane.position.x, plane.position.y - 0.4, 0.6); m.material.opacity = on ? 0.85 * (1 - ph) : 0; });
  };
  animate({t: 0});
  return {animate, T, wins: Kt.wins, lamps: Kt.lamps};
}
