// @ts-nocheck
// Мир «Халли» (26.12, «Разберём!», Ф0 «собери сам»). 1 ед. = 1 м. Полярная станция на плывущем льду.
// loc 0 — равнина со срезом годовых слоёв снега (sn — уровень снега, zc — где проходит срез), дом собирается на глазах;
// loc 1 — край ледника и море (dr — ползёт, cal — откалывается глыба); loc 2 — трещина и поезд из 8 модулей; loc 3 — макет: айсберг, 1 ед. = 1 км.
// q: t, loc, sn, zc, hy (высота пола), lift, crush, leg (0/1 есть ноги), step 0..4 (нога за ногой), fl/fh (ступни до/после), ski 0..1, dz (бульдозер x), rope,
//    wind, dr, cal, ghost, tip/cw (трещина), gp (зазор вагонов), mv (уехали), tra (тягачи), jk (рывок), cutl, aw, way, aur
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, hash3, hills} from '../kit';

export const NEAR = 0.8;
const cl = (v) => Math.min(1, Math.max(0, v));
const LX = 3.1, LZ = 2.35, X0 = -13, ML = 9;

export const T = {
  legT: [-3.1, 2.2, 2.4], jack: [3.1, 5.2, 2.5], skiT: [-3.1, 0.2, 2.8], pole: [-6.6, 3.6, 1.6], under: [0, 2.0, 1], layer: [5.5, 2.5, 0.1], edge: [4, -1, 5], house1: [-10, 6, 2.5],
  hskiT: [-22.8, 0.3, 2.8], midL: [-45, 6, 0],
  berg: [24, 2.6, 6], stn: [-6, 1, -6.6], crackM: [2, 1.6, 0], mid: [-11, 1.6, -7], red: [-13, 4, 3], heap: [3.1, 3.6, 2.6], snowT: [-7.5, 3.4, 2.2],
};
export const CAMS = {
  hook0: {pos: [5, 13, 24], look: [-9.2, 0.6, -1], fov: 48},
  hook1: {pos: [4, 14, 27], look: [-11.4, 0.2, -1], fov: 48},
  hs0: {pos: [-10, 3.2, 14], look: [-19.6, 1.8, 0], fov: 46},
  hs1: {pos: [-13.5, 3.2, 14], look: [-23, 1.8, 0], fov: 46},
  put0: {pos: [11, 8, 30], look: [0, 2.4, 0], fov: 44},
  put1: {pos: [9, 6, 28], look: [0, 1.8, 0], fov: 44},
  bury0: {pos: [9, 9, 30], look: [0, 2.0, 0], fov: 44},
  bury1: {pos: [6, 9.5, 30], look: [0, 2.4, 0], fov: 44},
  crush1: {pos: [4, 7, 23], look: [0, 1.4, 0], fov: 44},
  leg0: {pos: [-9, 4, 26], look: [0, 2.4, 0], fov: 44},
  leg1: {pos: [-6, 3, 24], look: [0, 2.4, 0], fov: 44},
  wind1: {pos: [4, 2.0, 21], look: [0, 2.6, 0], fov: 44},
  grow0: {pos: [8, 9, 28], look: [0, 2.8, 0], fov: 44},
  grow1: {pos: [6, 10, 27], look: [0, 3.4, 0], fov: 44},
  jack0: {pos: [10, 7, 18], look: [2.4, 2.8, 1], fov: 44},
  jack1: {pos: [8, 6.6, 19], look: [1.6, 3.0, 1], fov: 44},
  climb0: {pos: [8, 8, 24], look: [0, 4.4, 0], fov: 44},
  climb1: {pos: [10, 9, 25], look: [0, 6.0, 0], fov: 44},
  sea0: {pos: [8, 11, 58], look: [-0.5, -2, 0], fov: 48},
  sea1: {pos: [10, 10, 58], look: [0.5, -2, 0], fov: 48},
  sea2: {pos: [15, 9, 50], look: [2.5, -2.5, 0], fov: 48},
  ski0: {pos: [-9, 4.0, 15], look: [-2.4, 1.6, 1.5], fov: 44},
  ski1: {pos: [-10, 4.6, 17], look: [-3, 1.7, 1], fov: 44},
  tow0: {pos: [4, 9, 42], look: [-3.6, 2, 0], fov: 46},
  tow1: {pos: [1, 8, 40], look: [-4.2, 2, 0], fov: 46},
  long0: {pos: [15, 20, 38], look: [-27, 0, -4], fov: 46},
  long1: {pos: [16, 22, 39], look: [-26, -0.5, -4], fov: 46},
  split1: {pos: [17, 27, 40], look: [-28, -1, -4], fov: 46},
  test0: {pos: [24, 13, 9], look: [-12, 0, 0.6], fov: 46},
  test1: {pos: [27, 17, 8], look: [-12, -0.5, 0.4], fov: 46},
  far0: {pos: [16, 11, 25], look: [-18, 1.6, -5], fov: 46},
  far1: {pos: [6, 13, 27], look: [-25, 0.6, -6], fov: 46},
  map0: {pos: [4, 46, 42], look: [2, 0, -1], fov: 46},
  map1: {pos: [13, 62, 58], look: [9, 0, 0], fov: 46},
  night0: {pos: [9, 2.2, 25], look: [0, 6.4, 0], fov: 46},
  night1: {pos: [6, 2.0, 23], look: [0, 6.6, 0], fov: 46},
  cover: {pos: [11, 6, 24], look: [0, 3.2, 0], fov: 44},
};
export const ORBITS = {fin: {c: [0, 3.4, 0], r: [26, 23], h: [1.5, 3], a: [-28, 30], fov: 44}};

// ── корпус модуля: гранёный профиль, протянутый вдоль x; сминается (crush)
const PROF = [[0, -2.3], [1.1, -3.0], [2.9, -3.0], [4.3, -1.9], [4.3, 1.9], [2.9, 3.0], [1.1, 3.0], [0, 2.3]];
const dent = (x, c) => c * (1.25 * Math.exp(-((x - 0.4) ** 2) / 6) + 0.35 * Math.sin(x * 2.1) * 0.5 + 0.35);
function makeModule(K, parent, o = {}) {
  const {add, box, cyl} = K, role = o.role ?? 'modR', hk = o.hk ?? 1, g = new THREE.Group(); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const NX = 14, NP = PROF.length, geo = new THREE.BufferGeometry(), P = new Float32Array((NX + 1) * NP * 3 + 6), I = [];
  for (let i = 0; i < NX; i++) for (let j = 0; j < NP; j++) { const a = i * NP + j, b = i * NP + (j + 1) % NP; I.push(a, b, a + NP, b, b + NP, a + NP); }
  const cA = (NX + 1) * NP, cB = cA + 1; for (let j = 0; j < NP; j++) { I.push(cA, (j + 1) % NP, j); I.push(cB, NX * NP + j, NX * NP + (j + 1) % NP); }
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setIndex(I);
  let last = -1;
  const shape = (c) => { if (Math.abs(c - last) < 1e-5) return; last = c;
    for (let i = 0; i <= NX; i++) { const u = i / NX, x = lerp(-ML / 2, ML / 2, u), e = Math.min(1, Math.min(u, 1 - u) * 9), k = 0.88 + 0.12 * e;
      for (let j = 0; j < NP; j++) { const y = PROF[j][0] * hk, f = y / (4.3 * hk), n = 3 * (i * NP + j); P[n] = x; P[n + 1] = 0.12 * (1 - k) * 10 + y * k - dent(x + (j % 3) * 0.5, c) * f * f * 1.5; P[n + 2] = PROF[j][1] * k * (1 + 0.1 * c * f * Math.sin(x * 1.7 + j)); } }
    for (const [q, x] of [[cA, -ML / 2], [cB, ML / 2]]) { P[3 * q] = x; P[3 * q + 1] = 2 * hk - 0.5 * c; P[3 * q + 2] = 0; }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere(); };
  shape(0); add(geo, role, 0, 0, 0, {parent: body});
  // окна: тёмная рама и тёплые стёкла, с обеих сторон
  const wins = [];
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const w = new THREE.Group(); w.position.set(-2.6 + i * 2.6, 2.02 * hk, s * 3.0); body.add(w);
    box(2.0, 1.25 * hk, 0.16, 'frame', 0, 0, 0, {parent: w, r: 0.05, cast: false}); box(1.7, 0.95 * hk, 0.12, 'glass', 0, 0, s * 0.08, {parent: w, r: 0.03, cast: false, mat: {emissive: 1, win: 1, ei: 0.75}}); box(0.08, 0.95 * hk, 0.06, 'frame', 0, 0, s * 0.17, {parent: w, r: 0.02, cast: false}); wins.push([w, i]); }
  box(8.0, 0.32, 0.16, 'white', 0, 0.62, 2.76, {parent: body, r: 0.03, cast: false, rot: [-0.55, 0, 0]});
  // торцы: гармошка-переход
  for (const s of [-1, 1]) { box(0.3, 2.5, 2.5, 'frame', s * 4.62, 1.75, 0, {parent: body, r: 0.08}); box(0.14, 2.1, 2.1, 'bel', s * 4.8, 1.75, 0, {parent: body, r: 0.06}); }
  const roof = new THREE.Group(); body.add(roof); const ry = 4.3 * hk;
  box(1.5, 0.45, 1.5, 'white', -2.4, ry + 0.2, 0, {parent: roof, r: 0.08}); cyl(0.16, 0.16, 1.1, 'steel', 2.5, ry + 0.5, 0.6, {parent: roof, seg: 8}); cyl(0.26, 0.26, 0.16, 'frame', 2.5, ry + 1.1, 0.6, {parent: roof, seg: 8});
  cyl(0.05, 0.05, 2.4, 'steel', 3.4, ry + 1.2, -0.8, {parent: roof, seg: 6}); if (o.dome) add(new THREE.SphereGeometry(1.05, 10, 6, 0, 6.3, 0, 1.57), 'white', 0.6, ry - 0.05, 0, {parent: roof});
  box(8.2, 0.24, 3.9, 'steel', 0, 0.02, 0, {parent: body, r: 0.06});
  // ноги: стакан, шток, ступня → лыжа
  const legs = [];
  for (let i = 0; i < 4; i++) { const x = i % 2 ? -LX : LX, z = i < 2 ? LZ : -LZ, L = new THREE.Group(); L.position.set(x, 0, z); g.add(L);
    const sl = cyl(0.42, 0.42, 1, 'legY', 0, 0, 0, {parent: L, seg: 10}), ps = cyl(0.24, 0.24, 1, 'steel', 0, 0, 0, {parent: L, seg: 10}), ft = new THREE.Group(); L.add(ft);
    const pad = new THREE.Group(); ft.add(pad); cyl(0.75, 0.9, 0.24, 'legY', 0, 0.13, 0, {parent: pad, seg: 10}); cyl(0.36, 0.5, 0.3, 'steel', 0, 0.36, 0, {parent: ft, seg: 8});
    const sk = new THREE.Group(); ft.add(sk); box(3.7, 0.2, 1.25, 'ski', 0, 0.12, 0, {parent: sk, r: 0.05}); for (const s of [-1, 1]) box(0.95, 0.2, 1.25, 'ski', s * 2.18, 0.33, 0, {parent: sk, r: 0.05, rot: [0, 0, s * 0.5]}); box(1.5, 0.3, 0.6, 'legY', 0, 0.35, 0, {parent: sk, r: 0.05});
    legs.push({L, sl, ps, ft, pad, sk}); }
  // feet: [y ступни в мире], hy — пол
  const set = (hy, feet, ski, c, hasLegs) => {
    shape(c); wins.forEach(([w, i]) => { const d = dent(w.position.x, c); w.position.y = 2.02 * hk - d * 0.42; w.position.z = Math.sign(w.position.z) * (3 + 0.35 * c); w.rotation.z = c * (i - 1) * 0.1 - c * 0.05; }); roof.position.y = -dent(-0.5, c) * 1.25; roof.rotation.z = -0.08 * c;
    legs.forEach((l, i) => { const f = feet[i] - hy, on = hasLegs && f < -0.35; l.L.visible = on; if (!on) return;
      const sh = Math.min(1.5, -f * 0.55); l.sl.scale.y = sh; l.sl.position.y = 0.05 - sh / 2; const pl = Math.max(0.05, -f - 0.4); l.ps.scale.y = pl; l.ps.position.y = -pl / 2; l.ft.position.y = f;
      l.sk.visible = ski > 0.02; l.sk.scale.set(sm(cl(ski * 1.25)), 1, lerp(0.5, 1, sm(cl(ski * 1.25)))); l.pad.visible = ski < 0.6; });
  };
  return {g, set};
}
// ── тягач: кузов, кабина, гусеницы, отвал; едет в −x
function makeTractor(K, parent) {
  const {box, cyl} = K, g = new THREE.Group(); parent.add(g); const links = [];
  box(3.4, 0.9, 1.7, 'trac', 0.1, 1.25, 0, {parent: g, r: 0.08}); box(1.5, 1.25, 1.6, 'trac', 0.75, 2.2, 0, {parent: g, r: 0.1}); box(1.0, 0.7, 1.66, 'glassDark', 0.6, 2.4, 0, {parent: g, r: 0.04, cast: false}); box(0.08, 0.7, 1.2, 'glassDark', -0.02, 2.4, 0, {parent: g, r: 0.03, cast: false});
  box(1.7, 0.14, 1.75, 'white', 0.75, 2.9, 0, {parent: g, r: 0.04}); cyl(0.09, 0.09, 0.8, 'frame', -0.8, 2.0, 0.5, {parent: g, seg: 8}); cyl(0.14, 0.14, 0.2, 'lampO', 0.75, 3.06, 0, {parent: g, seg: 8, mat: {emissive: 1, ei: 0.9}});
  for (const s of [-1, 1]) { box(3.9, 0.95, 0.6, 'frame', 0, 0.5, s * 1.15, {parent: g, r: 0.3}); for (let i = 0; i < 4; i++) cyl(0.3, 0.3, 0.08, 'steel', -1.3 + i * 0.87, 0.48, s * 1.48, {parent: g, seg: 10, rot: [Math.PI / 2, 0, 0], cast: false}); for (let i = 0; i < 8; i++) links.push([box(0.16, 0.1, 0.62, 'bel', 0, 1.0, s * 1.15, {parent: g, r: 0.02, cast: false}), i]); }
  box(0.25, 1.1, 3.1, 'blade', -2.6, 0.62, 0, {parent: g, r: 0.05, rot: [0, 0, -0.15]}); for (const s of [-1, 1]) box(1.2, 0.16, 0.16, 'frame', -2.0, 0.6, s * 0.7, {parent: g, r: 0.03});
  return {g, roll: (d) => links.forEach(([m, i]) => { m.position.x = 1.6 - (((i / 8 * 3.2 + -d) % 3.2) + 3.2) % 3.2; })};
}

export function build(scene, sky) {
  const K = makeKit(scene, {modR: '#d24a35', modB: '#3f7fae', frame: '#2d3440', bel: '#59636f', steel: '#a9b4be', legY: '#edb63a', ski: '#e8e3d6', trac: '#f08a2c', blade: '#e9c14a', lampO: '#ffb03a',
    s0: '#e2eeff', s1: '#a9cdec', s2: '#a3c9e6', ice1: '#9fc8e2', ice2: '#7fb2d4', ice3: '#5f97c0', dune: '#dfecfd', far: '#d3e2f0', poleR: '#d84a3a', crate: '#d99a3c', crate2: '#4f9a78', drum: '#3f7fae', arrow: '#ffcf3a', sea: '#2d6f97', heapC: '#f8fafd', stT: '#ffd54a', flagK: '#2d3440'});
  const {add, box, cyl, cloud, blob, M} = K, DS = {side: THREE.DoubleSide};
  const sun = scene.children.find((o) => o.isDirectionalLight && o.castShadow);
  cloud(sky, -46, 44, -150, 5, 3); cloud(sky, 34, 58, -170, 6, 9); cloud(sky, 70, 36, -160, 4.5, 14);
  const loc = [0, 1, 2, 3].map(() => { const g = new THREE.Group(); scene.add(g); return g; });
  const inG = (n, f) => { const L = []; const ks = scene.children.length; f(); const mv = scene.children.slice(ks); mv.forEach((m) => { loc[n].add(m); L.push(m); }); return L; };
  // дальние снежные гряды — общие
  const ridge = []; { const ks = scene.children.length; hills(K, 'far', -95, -150, (x, z) => -2 + 9 * Math.exp(-(((x + 40) / 34) ** 2)) * cl((-z - 95) / 30) + 6 * Math.exp(-(((x - 46) / 26) ** 2)) * cl((-z - 95) / 30), 7); ridge.push(...scene.children.slice(ks)); }
  // заструги — низкие вытянутые бугры
  const dunes = (parent, n, seed, x0, x1, z0, z1, avoid) => { const geo = blob(1, seed, 0.2, 1.3, 1, 1, 1, 1), im = new THREE.InstancedMesh(geo, M('dune'), n), r = rnd(seed), m = new THREE.Matrix4(), qn = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < n; i++) { let x = lerp(x0, x1, r()), z = lerp(z0, z1, Math.pow(r(), 1.4)); const s = 0.6 + 1.5 * r(); if (avoid && avoid(x, z)) { x += 30; z -= 30; } qn.setFromEuler(e.set(0, 0.3 + 0.3 * r(), 0)); m.compose(new THREE.Vector3(x, 0, z), qn, new THREE.Vector3(s * 2.6, 0.16 + 0.2 * r(), s * 0.8)); im.setMatrixAt(i, m); }
    im.receiveShadow = true; im.castShadow = false; im.frustumCulled = false; parent.add(im); return im; };

  // ══ loc 0: равнина, срез годовых слоёв
  const G0 = loc[0], slabs = new THREE.Group(); G0.add(slabs); const SB = [];
  for (let k = -6; k < 9; k++) { const geo = new THREE.BoxGeometry(260, 1, 170, 20, 1, 14); geo.translate(0, 0.5, -85); const m = add(geo, k % 2 ? 's0' : k < -2 ? 's2' : 's1', 0, k, 0, {parent: slabs, cast: false}); SB.push([m, k]); }
  { let y = -6; for (const [h, r] of [[3, 'ice1'], [5, 'ice2'], [30, 'ice3']]) { const geo = new THREE.BoxGeometry(260, h, 170, 20, 2, 14); geo.translate(0, -h / 2, -85); add(geo, r, 0, y, 0, {parent: slabs, cast: false}); y -= h; } }
  const capG = new THREE.BoxGeometry(260, 0.3, 170, 20, 1, 14); capG.translate(0, -0.15, -84.96); const cap0 = add(capG, 's0', 0, 0, 0, {parent: slabs, cast: false}); // верх снега — всегда один слой одного цвета
  const top0 = new THREE.Group(); G0.add(top0); dunes(top0, 90, 5, -60, 60, -7, -90);
  const poleG = new THREE.Group(); G0.add(poleG);
  // мерный шест: метр красный, метр белый
  for (let i = 0; i < 9; i++) cyl(0.13, 0.13, 1, i % 2 ? 'white' : 'poleR', -6.1, i + 0.5, 1.6, {parent: poleG, seg: 8}); box(1.0, 0.6, 0.06, 'poleR', -5.55, 8.7, 1.6, {parent: poleG, r: 0.02});
  // ящики и бочки: снег их постепенно прячет
  { const r = rnd(8); [[8.5, -3, 1.6, 'crate'], [10.4, -3.4, 1.3, 'crate2'], [9.3, -5.2, 1.4, 'crate'], [-10.5, -6, 1.7, 'crate2']].forEach(([x, z, s, c]) => box(s, s, s, c, x, s / 2, z, {parent: G0, r: 0.06, rot: [0, r(), 0]})); for (let i = 0; i < 4; i++) cyl(0.35, 0.35, 1.0, 'drum', -9 - i * 0.85, 0.5, -2.6 - (i % 2) * 0.7, {parent: G0, seg: 10}); }
  const home = makeModule(K, G0, {role: 'modR', dome: 1});
  const mounds = []; for (let i = 0; i < 4; i++) { const x = i % 2 ? -LX : LX, z = i < 2 ? LZ : -LZ, geo = new THREE.CylinderGeometry(1.25, 2.1, 1, 9); geo.translate(0, 0.5, 0); mounds.push(add(geo, 'heapC', x, 0, z, {parent: G0})); }
  const dozer = makeTractor(K, G0), push = add(blob(1.1, 21, 0.25, 1.4, 0.9, 0.7, 1.5), 'heapC', 0, 0, 0, {parent: G0}), rope0 = cyl(0.07, 0.07, 1, 'frame', 0, 0, 0, {parent: G0, seg: 6});
  // метель: редкие полупрозрачные штрихи
  const NW = 110, wM = new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false}), wind = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.07, 0.07), wM, NW); wind.userData.noLine = true; wind.frustumCulled = false; wind.renderOrder = 6; G0.add(wind);
  const wS = []; { const r = rnd(31); for (let i = 0; i < NW; i++) wS.push([r() * 50, r(), r(), 0.8 + 0.5 * r()]); } const wm = new THREE.Matrix4(), wq = new THREE.Quaternion(), wv = new THREE.Vector3(), ws = new THREE.Vector3();
  const lampG = new THREE.PointLight('#ffcf8a', 0, 16, 1.6); lampG.position.set(0, 3, 5.5); G0.add(lampG);
  // сияние и звёзды
  const aurM = [], aurG = new THREE.Group(); G0.add(aurG);
  [['#4fae8c', -110, 42, 24, 0.0], ['#5aa9b8', -122, 56, 20, 1.7], ['#7d86c4', -134, 68, 16, 3.1]].forEach(([c, z, y, h, ph]) => { const n = 80, P = [], C = [], I = [], a = new THREE.Color(c); for (let i = 0; i <= n; i++) { const x = -90 + 180 * i / n, yy = y + 6 * Math.sin(i * 0.07 + ph), zz = z + 9 * Math.sin(i * 0.16 + ph), e = Math.sin(Math.PI * i / n); P.push(x, yy, zz, x + 3, yy + h * 0.3, zz, x + 8, yy + h, zz); C.push(0, 0, 0, a.r * e, a.g * e, a.b * e, 0, 0, 0); if (i < n) { const q = 3 * i; for (const d of [0, 1]) I.push(q + d, q + d + 1, q + d + 3, q + d + 1, q + d + 4, q + d + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const m = new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false}); const o = new THREE.Mesh(g, m); o.userData.noLine = true; aurG.add(o); aurM.push([m, o, ph]); });
  { const r = rnd(4), geo = new THREE.OctahedronGeometry(0.42, 0), im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({color: '#e8eeff', fog: false}), 90), m = new THREE.Matrix4(); for (let i = 0; i < 90; i++) { m.makeScale(1, 1, 1).setPosition(-110 + 220 * r(), 22 + 105 * r(), -165); im.setMatrixAt(i, m); } im.userData.noLine = true; im.frustumCulled = false; aurG.add(im); }

  // ══ плита по контуру (x, z) от y0 до y1
  const slab = (parent, pts, y0, y1, role) => { const s = new THREE.Shape(); pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z))); s.closePath(); const g = new THREE.ExtrudeGeometry(s, {depth: y1 - y0, bevelEnabled: false}); g.rotateX(-Math.PI / 2); return add(g, role, 0, y0, 0, {parent, cast: false}); };
  // ══ loc 1: край ледника
  const G1 = loc[1], shelf = new THREE.Group(), chunk = new THREE.Group(); G1.add(shelf); shelf.add(chunk); const ZF = 5;
  const jag = (x, sd) => { const o = []; for (let i = 0; i <= 26; i++) { const z = ZF - i * 6.2; o.push([x + (hash3(i, sd, 1) - 0.5) * 3.2 * (i ? 1 : 0.2), z]); } return o; };
  const eA = jag(0, 3), eB = jag(8.5, 8), LAY = [[-1, 0, 's0'], [-2, -1, 's1'], [-3, -2, 's0'], [-4.2, -3, 's1'], [-6.5, -4.2, 'ice1'], [-13, -6.5, 'ice2'], [-24, -13, 'ice3']];
  for (const [a, b, r] of LAY) { slab(shelf, [[-190, ZF], ...eA, [-190, -156]], a, b, r); slab(chunk, [...eA, ...eB.slice().reverse()], a, b, r); }
  const d1 = new THREE.Group(); shelf.add(d1); dunes(d1, 50, 11, -60, -3, -6, -80);
  const home1 = makeModule(K, shelf, {role: 'modR', dome: 1}); home1.g.position.x = X0 + 2.5;
  const seaT = new THREE.Mesh(new THREE.PlaneGeometry(420, 170), new THREE.MeshStandardMaterial({color: '#3a81a8', roughness: 0.5, flatShading: true})); seaT.rotation.x = -Math.PI / 2; seaT.position.set(0, -5, ZF - 85.02); seaT.receiveShadow = true; G1.add(seaT);
  { const g = new THREE.PlaneGeometry(420, 70, 1, 10), p = g.attributes.position, c = [], a = new THREE.Color('#3f8fb6'), b = new THREE.Color('#123a5c'); for (let i = 0; i < p.count; i++) { const k = a.clone().lerp(b, Math.pow(cl((35 - p.getY(i)) / 40), 0.8)); c.push(k.r, k.g, k.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    const f = new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false, fog: false})); f.position.set(0, -40, ZF + 0.6); f.renderOrder = 5; f.userData.noLine = true; G1.add(f); const bk = new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors: true, fog: false})); bk.position.set(0, -40.3, -40); bk.userData.noLine = true; G1.add(bk); }
  { const r = rnd(12); for (let i = 0; i < 9; i++) add(blob(1.4 + 1.8 * r(), 40 + i, 0.3, 1.4, 1.3, 0.55, 1), i % 2 ? 's0' : 's1', 16 + 34 * r(), -4.9, -6 - 46 * r(), {parent: G1}); }
  const arrG = (() => { const s = new THREE.Shape(); s.moveTo(0, -0.5); s.lineTo(4.6, -0.5); s.lineTo(4.6, -1.25); s.lineTo(7, 0); s.lineTo(4.6, 1.25); s.lineTo(4.6, 0.5); s.lineTo(0, 0.5); s.closePath(); return new THREE.ShapeGeometry(s); })();
  const arr1 = add(arrG, 'arrow', -12, -9.4, ZF + 0.9, {parent: G1, cast: false, material: new THREE.MeshBasicMaterial({color: '#ffcf3a', side: THREE.DoubleSide})});
  const ghost = []; for (let i = 0; i < 9; i++) ghost.push(box(0.34, 0.8, 0.12, 'stT', X0 + 7.3, 0.6 + i * 1.25, ZF - 1, {parent: G1, r: 0.03, cast: false, mat: {emissive: 1, ei: 0.4}}));
  const spl = []; { const r = rnd(6); for (let i = 0; i < 26; i++) spl.push([add(blob(0.35 + 0.35 * r(), i, 0.25, 1.4), 's0', 0, 0, 0, {parent: G1, cast: false}), r(), r(), r()]); }

  // ══ loc 2: трещина вдоль z и поезд вдоль −x
  const G2 = loc[2], NR = 90, Z0 = 46, Z1 = -150, crX = (i) => 2.2 * (hash3(i, 5, 2) - 0.5) + 1.6 * Math.sin(i * 0.35), zR = (i) => lerp(Z0, Z1, i / NR);
  const bands = [[0, -1.2, 's1'], [-1.2, -2.4, 's0'], [-2.4, -4.4, 'ice1'], [-4.4, -8, 'ice2'], [-8, -13, 'ice3']], ED = [];
  const strip = (role, rev) => { const g = new THREE.BufferGeometry(), I = []; for (let i = 0; i < NR; i++) { const q = 2 * i; if (rev) I.push(q, q + 2, q + 1, q + 2, q + 3, q + 1); else I.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NR + 1) * 6), 3)); g.setIndex(I); const m = add(g, role, 0, 0, 0, {parent: G2, cast: false, mat: DS}); m.frustumCulled = false; return m; };
  for (const s of [-1, 1]) { ED.push([strip('s0', s < 0), s, 0, 0, 1]); for (const [a, b, r] of bands) ED.push([strip(r, s > 0), s, a, b, 0]); }
  const wat2 = new THREE.Mesh(new THREE.PlaneGeometry(60, 200), new THREE.MeshStandardMaterial({color: '#1f5a80', roughness: 0.5})); wat2.rotation.x = -Math.PI / 2; wat2.position.set(0, -11, -52); G2.add(wat2);
  dunes(G2, 110, 15, -100, -7, 16, -90, (x, z) => Math.abs(z) < 4.5 || Math.abs(z + 0) < 4.5); dunes(G2, 26, 19, 7, 50, 12, -70); dunes(G2, 34, 23, -46, -8, 32, 11);
  const train = []; for (let i = 0; i < 8; i++) { const red = i === 0, m = makeModule(K, G2, {role: red ? 'modR' : 'modB', dome: red}); const tr = makeTractor(K, G2), rp = cyl(0.07, 0.07, 1, 'frame', 0, 0, 0, {parent: G2, seg: 6, rot: [0, 0, Math.PI / 2]}); const ct = []; for (let j = 0; j < 6; j++) ct.push(box(0.14, 0.62, 0.14, 'stT', 0, 0, 0, {parent: G2, r: 0.03, cast: false, mat: {emissive: 1, ei: 0.5}})); train.push({m, tr, rp, ct}); }
  const poles2 = []; for (let i = 0; i < 12; i++) { cyl(0.06, 0.06, 2.4, 'flagK', -12 - i * 13, 1.2, 7.5, {parent: G2, seg: 6}); box(0.8, 0.5, 0.05, 'poleR', -12.4 - i * 13, 2.15, 7.5, {parent: G2, r: 0.02}); }

  // ══ loc 3: макет, 1 ед. = 1 км
  const G3 = loc[3], berg = new THREE.Group(); G3.add(berg); const N3 = 22, eC = []; for (let i = 0; i <= N3; i++) { const u = i / N3; eC.push([2 + 9 * Math.sin(u * 2.6) + 1.8 * (hash3(i, 9, 4) - 0.5) - 6 * u * u, lerp(34, -30, u)]); }
  const outB = []; for (let i = 0; i <= 14; i++) { const u = i / 14; outB.push([26 + 9 * Math.sin(u * 3.1) + 2.4 * (hash3(i, 2, 7) - 0.5) - 8 * (1 - u) * (1 - u), lerp(-22, 24, u)]); }
  const inner = eC.filter((p) => p[1] < 25 && p[1] > -23);
  for (const [a, b, r] of [[-0.9, 0, 's0'], [-1.8, -0.9, 'ice1'], [-3.2, -1.8, 'ice2']]) { slab(G3, [[-120, 34], ...eC, [-120, -30]], a, b, r); slab(G3, [[-120, -30], [eC[N3][0], -30], [2, -44], [10, -60], [6, -110], [-120, -110]], a, b, r); slab(berg, [...inner, ...outB], a, b, r); }
  const sea3 = new THREE.Mesh(new THREE.PlaneGeometry(500, 400), new THREE.MeshStandardMaterial({color: '#2f789f', roughness: 0.6})); sea3.rotation.x = -Math.PI / 2; sea3.position.set(0, -2.4, -60); sea3.receiveShadow = true; G3.add(sea3);
  { const s3 = new THREE.Group(); s3.position.set(-3.6, 0, -6.6); s3.scale.setScalar(0.62); G3.add(s3); for (let i = 0; i < 8; i++) { box(1.5, 1.0, 1.1, i === 3 ? 'modR' : 'modB', -i * 1.75, 0.95, 0, {parent: s3, r: 0.12}); for (const x of [-0.45, 0.45]) box(0.2, 0.5, 0.8, 'legY', -i * 1.75 + x, 0.26, 0, {parent: s3, r: 0.03}); } }
  const way = []; for (let i = 0; i < 13; i++) way.push(box(1.0, 0.16, 0.42, 'arrow', lerp(6.4, -1.6, i / 12), 0.12, lerp(6, -5.6, i / 12), {parent: G3, r: 0.04, cast: false, rot: [0, -0.97, 0], mat: {emissive: 1, ei: 0.35}}));
  const old3 = new THREE.Group(); old3.position.set(7.4, 0, 7); G3.add(old3); cyl(0.12, 0.12, 3, 'flagK', 0, 1.5, 0, {parent: old3, seg: 6}); box(1.5, 0.9, 0.1, 'poleR', 0.8, 2.6, 0, {parent: old3, r: 0.03});
  dunes(G3, 40, 27, -45, -4, 28, -28, (x, z) => x > -36 && x < -10 && Math.abs(z + 6) < 4);
  { const r = rnd(44); for (let i = 0; i < 12; i++) add(blob(0.7 + 0.8 * r(), 80 + i, 0.3, 1.4, 1.3, 0.5, 1), 's0', 14 + 40 * r(), -2.2, 30 + 14 * r() - (i % 2) * 74, {parent: G3, cast: false}); }

  const Y = new THREE.Vector3(0, 1, 0), va = new THREE.Vector3(), vb = new THREE.Vector3();
  const link = (m, a, b) => { va.set(...a); vb.set(...b); const L = va.distanceTo(vb); m.position.copy(va).add(vb).multiplyScalar(0.5); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(Y, vb.sub(va).normalize()); };
  let sR = 0; const dome = sky.children.find((o) => o.material?.uniforms?.low), hemi = scene.children.find((o) => o.isHemisphereLight), cW = new THREE.Color('#ffffff'), cG = new THREE.Color('#a8c2e0'), cL = new THREE.Color('#dcebf7'), cM = new THREE.Color('#bcd8ee'), cF = new THREE.Color('#d9e7f3');
  const animate = (q) => {
    const t = q.t ?? 0, L = Math.round(q.loc ?? 0); loc.forEach((g, i) => (g.visible = i === L)); ridge.forEach((m) => { m.visible = L !== 3; m.position.y = L === 0 ? (q.sn ?? 0) - 0.4 : L === 1 ? 0 : 0; });
    { const k = q.cool ?? 0.8; sun.color.lerp(cW, k); hemi.groundColor.lerp(cG, k); hemi.color.lerp(cW, k * 0.4); if (dome) { dome.material.uniforms.low.value.lerp(cL, k * 0.85); dome.material.uniforms.mid.value.lerp(cM, k * 0.85); } if (scene.fog) scene.fog.color.lerp(cF, k * 0.85); }
    if (sun) { const c = [[0, 0, 0], [0, 0, 0], [-18, 0, 0], [0, 0, 0]][L], R = [26, 32, 46, 52][L]; sun.position.x += c[0]; sun.position.multiplyScalar(1); sun.target.position.set(c[0], -2 + (L === 0 ? (q.sn ?? 0) : 0), -2); if (L === 0) sun.position.y += q.sn ?? 0; if (L > 1) { sun.position.x = c[0] + (sun.position.x - c[0]) * 2; sun.position.y *= 2; sun.position.z *= 2; } if (sR !== R) { sR = R; const k = sun.shadow.camera; k.left = k.bottom = -R; k.right = k.top = R; k.far = 160; k.updateProjectionMatrix(); } }
    if (L === 0) {
      const sn = q.sn ?? 0, hy = (q.hy ?? 0) + 14 * Math.pow(1 - cl(1 - (q.lift ?? 0)), 1.0) * (q.lift ? 1 : 0), step = q.step ?? 0, fl = q.fl ?? sn, fh = q.fh ?? sn;
      poleG.visible = (q.pole ?? 1) > 0.5; slabs.position.z = q.zc ?? ZF; SB.forEach(([m, k]) => { const h = cl(sn - 0.15 - k); m.visible = h > 0.02; m.scale.y = Math.max(0.02, h); }); cap0.position.y = sn; top0.position.y = sn - 0.03;
      const ord = [0, 1, 2, 3], feet = ord.map((i) => { const u = cl(step - i); if (u <= 0) return fl; const up = (q.hy ?? 0) - 1.15; return u < 0.45 ? lerp(fl, Math.max(up, fh), sm(u / 0.45)) : lerp(Math.max(up, fh), fh, sm((u - 0.65) / 0.35)); });
      mounds.forEach((m, i) => { const u = sm(cl((cl(step - i) - 0.3) / 0.35)), h = fh - sn; const kk = (0.5 + 0.5 * u) * sm(cl(h / 0.7)); m.visible = u > 0.01 && kk > 0.02; m.position.y = sn; m.scale.set(kk, Math.max(0.01, h * u), kk); });
      home.g.position.y = hy; home.set(hy, feet, q.ski ?? 0, q.crush ?? 0, (q.leg ?? 1) > 0.5);
      const dz = q.dz, on = dz !== undefined && dz < 60; dozer.g.visible = on; push.visible = on && (q.pushOn ?? 0) > 0.5; if (on) { dozer.g.position.set(dz, sn, q.dzz ?? 0); dozer.roll(q.spin ?? dz); push.position.set(dz - 3.6, sn + 0.35, q.dzz ?? 0); }
      rope0.visible = on && (q.rope ?? 0) > 0.05; if (rope0.visible) link(rope0, [dz + 1.8, sn + 1.0, 0], [lerp(dz + 1.8, -4.6, sm(q.rope)), lerp(sn + 1.0, hy + 0.3, sm(q.rope)), 0]);
      const w = q.wind ?? 0; wind.visible = w > 0.02; wM.opacity = 0.62 * w; if (wind.visible) { const wy = q.wy ?? 0; for (let i = 0; i < NW; i++) { const [a, b, c, s] = wS[i], x = ((a + t * 13 * s) % 50) - 25; let y = i % 5 ? sn + 0.35 + b * 3.0 : sn + 5 + b * 7; if (wy > 0.5) y = sn + 0.3 + b * 9; const z = -6 + c * 11, e = Math.min(1, (25 - Math.abs(x)) / 6); wv.set(x, y + 0.25 * Math.sin(x * 0.4 + a), z); ws.set(e * s, 1, 1); wm.compose(wv, wq, ws); wind.setMatrixAt(i, wm); } wind.instanceMatrix.needsUpdate = true; }
      const au = q.aur ?? 0; aurG.visible = au > 0.01; aurG.position.y = sn; aurM.forEach(([m, o, ph]) => { m.opacity = 0.75 * au * (0.8 + 0.2 * Math.sin(t * 0.8 + ph)); o.position.x = 5 * Math.sin(t * 0.25 + ph); }); lampG.intensity = 22 * au; lampG.position.y = hy + 2.5;
    } else if (L === 1) {
      const dr = q.dr ?? 0, c = q.cal ?? 0; shelf.position.x = dr; home1.g.position.y = 4; home1.set(4, [0, 0, 0, 0], q.ski ?? 0, 0, true);
      const e = sm(c); chunk.position.set(5.5 * e, -2.6 * Math.sin(Math.PI * cl(c * 1.1)) * 0.8 - 1.4 * e, 0); chunk.rotation.z = -0.2 * e - 0.05 * Math.sin(8 * c) * e;
      const g = q.ghost ?? 0; ghost.forEach((m, i) => { const v = sm(cl(g * 1.8 - i * 0.09)); m.visible = v > 0.01; m.scale.setScalar(Math.max(0.01, v)); }); arr1.visible = (q.arr ?? 0) > 0.01; arr1.scale.set(Math.max(0.01, q.arr ?? 0), Math.max(0.01, Math.min(1, (q.arr ?? 0) * 2)), 1); arr1.position.x = -12 + dr;
      spl.forEach(([m, a, b, d], i) => { const u = cl((c - 0.3 - 0.12 * a) / 0.6); m.visible = u > 0.01 && u < 0.99; m.position.set(dr + 9 + 6 * e + (b - 0.3) * 9 * u, -5 + (5 + 6 * a) * 4 * u * (1 - u) * 0.6, 4 - 16 * d); m.scale.setScalar(Math.sin(Math.PI * u) + 0.05); });
    } else if (L === 2) {
      const tip = q.tip ?? 60, cw = q.cw ?? 7, aw = q.aw ?? 0; const W = [], C = []; for (let i = 0; i <= NR; i++) { const z = zR(i); W.push(cw * Math.pow(cl((z - tip) / 55), 0.8) / 2 * (0.86 + 0.28 * hash3(i, 3, 8))); C.push(crX(i)); }
      ED.forEach(([m, s, a, b, top]) => { const p = m.geometry.attributes.position.array; for (let i = 0; i <= NR; i++) { const x = C[i] + s * W[i] + (s > 0 ? aw : 0), z = zR(i), o = 6 * i; if (top) { p[o] = x; p[o + 1] = 0; p[o + 2] = z; p[o + 3] = s * 220; p[o + 4] = 0; p[o + 5] = z; } else { p[o] = x + s * 0.12 * a * 0; p[o + 1] = a; p[o + 2] = z; p[o + 3] = x; p[o + 4] = b; p[o + 5] = z; } if (!top) m.visible = tip < 45; } m.geometry.attributes.position.needsUpdate = true; m.geometry.computeVertexNormals(); });
      const gp = q.gp ?? 11, mv = q.mv ?? 0, tra = q.tra ?? 1, jk = q.jk ?? 0, cu = q.cutl ?? 0;
      train.forEach(({m, tr, rp, ct}, i) => { const x = X0 - i * (ML + 0.75 + gp) - mv + 0.12 * jk * Math.sin(t * 34) * (i === 7 ? 1 : 0.3); m.g.position.set(x, 2.6, 0); m.set(2.6, [0, 0, 0, 0], 1, 0, true);
        const on = tra > 0.5 ? gp > 7 : i === 7; tr.g.visible = rp.visible = on; if (on) { const tx = x - 4.6 - 2.6 - 2.2; tr.g.position.set(tx, 0, 0); tr.roll(tra > 0.5 ? x : -t * 5 * jk); link(rp, [tx + 1.8, 1.0, 0], [x - 4.6, 2.9, 0]); }
        ct.forEach((c, j) => { const v = i < 7 ? sm(cl(cu * 2 - i * 0.14)) * (1 - cl(gp / 2)) : 0; c.visible = v > 0.02; c.position.set(x - 4.9, 2.4 + j * 0.95, 3.25); c.scale.setScalar(Math.max(0.02, v)); }); });
    } else {
      const a = q.aw ?? 0; berg.position.set(0.05 + 7 * a, 0, 2 * a); berg.rotation.y = -0.1 * a; const w = q.way ?? 0; way.forEach((m, i) => { const v = sm(cl(w * 14 - i)); m.visible = v > 0.02; m.scale.setScalar(Math.max(0.02, v)); });
    }
  };
  return {animate, wins: K.wins, lamps: K.lamps};
}
