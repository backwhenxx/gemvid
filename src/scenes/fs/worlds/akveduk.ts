// @ts-nocheck
// Мир «Как устроен акведук Пон-дю-Гар» (03.12). 1 ед. = 2 м. Долина Гардона идёт вдоль z (река петляет вдали), мост — поперёк, по оси x
// в плоскости z=0: три яруса арок (низ 0..11, середина 11..21, верх 21..23.5), сверху канал (стенки до 24.4, плиты до 24.6).
// На участке канала OX0..OX1 передняя стенка снята (разрез): видно воду, слои извести (известь растёт кольцами внутрь, q.sinter).
// Карта: канал продолжается по плато, трасса рисуется от родника (дальний левый край) через мост к городу Ним с ареной.
// q: t, flow (струи и листья в канале), lid (0 — плиты над разрезом на месте, 1 — сняты), tier (0..3 подсветка ярусов), tape (лента 49 м),
//    block (6-тонный блок опускается на уступ), level (уровень на плитах), route (0..1 трасса), drop (0..1 капля по трассе), sinter (0..0.275).
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, hash3, vnoise} from '../kit';

export const NEAR = 0.3;
const P = 24.0, OX0 = 8, OX1 = 20, XCH0 = -112, XCH1 = 76, CF = 23.5, CT = 24.4, IN = 0.3, BD = 0.025, NB = 11;
const xcOf = (z) => -5 + 18 * Math.sin(z / 70) * sm((Math.abs(z) - 25) / 60);
export function S(x, z) {
  const d = x - xcOf(z), ad = Math.abs(d);
  const rise = d < 0 ? sm((ad - 34) / 40) : sm((ad - 31) / 23);
  const floor = ad < 11 ? lerp(-1.6, 0.3, sm((ad - 6) / 5)) : 0.3 + 0.25 * (vnoise(x * 0.15, 2, z * 0.15) - 0.5) * sm((ad - 13) / 4);
  const pl = 5 * (vnoise(x * 0.018, 1, z * 0.018) - 0.5) * sm((ad - 70) / 30);
  return floor + (P - floor) * rise + pl * rise;
}
const TIERS = [
  {y0: 0, top: 11, dep: 3, x0: -40, x1: 30, span: 8.5, ct: 1.2, c: Array.from({length: 6}, (_, i) => -5 + (i - 2.5) * 11), under: null},
  {y0: 11, top: 21, dep: 2.25, x0: -78, x1: 51, span: 8.5, ct: 1.0, c: Array.from({length: 11}, (_, i) => -5 + (i - 6 + 0.5) * 11), under: [-40, 30]},
  {y0: 21, top: CF, dep: 1.5, x0: -82.5, x1: 46.8, span: 2.4, ct: 0.4, c: Array.from({length: 35}, (_, j) => -5 + (j - 21 + 0.5) * 11 / 3), under: [-78, 51]},
];
const arm = (off, x0) => { const A = [[x0, 0]]; for (let z = -30; z >= -230; z -= 25) A.push([xcOf(z) + off * sm((-z - 10) / 60) + (x0 - xcOf(z)) * (1 - sm((-z - 10) / 60)), z]); return A; };
const ROUTE_L = arm(-60, XCH0).concat([[-62, -246]]).reverse();
const ROUTE_R = arm(54, XCH1).concat([[66, -248]]);
const SRC = [-62, -252], CITY = [70, -262];
export const T = {
  water: [15, 24.0, 0.1], channel: [14, 24.3, -0.3], slabs: [3, 24.65, 0], lid: [14, 24.7, 0],
  tier1: [-21.5, 7, 1.5], tier2: [-27, 16.5, 1.13], tier3: [-29.3, 22.4, 0.76], tape: [-27, 24.6, 2.0], river: [-5, -0.2, 20],
  block: [6, 11.6, 1.3], boss: [-16.6, 6, 1.6], source: [SRC[0], S(SRC[0], SRC[1]) + 1, SRC[1]], city: [CITY[0] - 4, S(CITY[0], CITY[1]) + 4, CITY[1]],
  bridgeMap: [-20, 24.6, 0], level: [-11, 25.1, 0], face: [20, 24.0, 0.55], bands: [20, 23.95, 0.24], wall: [20, 24.2, 0.6],
};
export const CAMS = {
  hookA: {pos: [11.4, 25.0, 2.6], look: [15.5, 23.95, -0.2], fov: 40},
  hookB: {pos: [3, 28, 15], look: [13, 23.4, 0], fov: 40},
  wide: {pos: [25, 6, 75], look: [-12, 14, 0], fov: 40},
  tiers: {pos: [17, 9, 50], look: [-12, 12, 0], fov: 40},
  stones: {pos: [13, 13.2, 10], look: [5, 11.2, 1.3], fov: 40},
  top: {pos: [4, 27, 7], look: [14, 24, 0], fov: 40},
  map: {pos: [-8, 340, 60], look: [-8, 0, -120], fov: 40},
  map2: {pos: [-8, 322, 44], look: [-8, 0, -124], fov: 40},
  slope: {pos: [-26, 27.5, 14], look: [-9, 24.6, 0], fov: 40},
  flow: {pos: [12.6, 24.75, 3.0], look: [15.6, 23.95, 0], fov: 40},
  section: {pos: [17.2, 24.45, 2.0], look: [20, 23.95, 0.4], fov: 40},
  section2: {pos: [17.7, 24.36, 1.7], look: [20, 23.95, 0.4], fov: 40},
  bands: {pos: [18.5, 24.2, 1.25], look: [20, 23.92, 0.35], fov: 40},
  mid: {pos: [6, 27, 11], look: [16, 23.8, 0], fov: 40},
  end: {pos: [28, 7, 82], look: [-10, 14, 0], fov: 40},
  cover: {pos: [22, 7, 60], look: [-10, 14, 0], fov: 40},
};

function stoneTex(seed) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'), r = rnd(seed);
  g.fillStyle = '#d9bb8c'; g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 32; row++) {
    const off = row % 2 ? 12 : 0;
    for (let col = -1; col < 11; col++) {
      const l = 0.93 + r() * 0.12, w = 24;
      g.fillStyle = `rgb(${Math.round(217 * l)},${Math.round(187 * l)},${Math.round(140 * l)})`;
      g.fillRect(col * w + off, row * 8, w, 8);
      g.fillStyle = 'rgba(120,90,60,0.10)'; g.fillRect(col * w + off, row * 8, 1, 8);
    }
    g.fillStyle = 'rgba(120,90,60,0.10)'; g.fillRect(0, row * 8, 256, 1);
  }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 8, 1 / 8); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 260; scene.fog.far = 700; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -150; c.right = 150; c.top = 150; c.bottom = -150; c.near = -240; c.far = 320; c.updateProjectionMatrix(); o.shadow.mapSize.set(4096, 4096); o.shadow.normalBias = 0.1; } });
  const Kt = makeKit(scene, {stoneB: '#c9a978', stoneD: '#b59466', sin1: '#f1e6cc', sin2: '#c8ad84', sinP: '#e2d2ae', pebble: '#cfc3ad', olive: '#8a9a62', olive2: '#a3ad74',
    cyp: '#3f6a45', scrub: '#7f9150', route: '#2f8fe0', pool: '#3f9fe0', roof: '#c8603e', wall: '#efe0c4', sand: '#e6cf9c', levelY: '#f2c230', vial: '#e6f2ee', bubble: '#bff06a', rope: '#8a6a44', leafO: '#d98a3a'});
  const {add, box, cyl, blob, tree, cloud, tube} = Kt;

  // ── земля: сетка с цветами вершин (галька у реки, трава, известняк на крутых склонах, гаррига на плато)
  {
    const xs = [], zs = [];
    for (let x = -270; x <= 270 + 1e-6; x += Math.abs(x + 5) < 95 ? 1.5 : 5) xs.push(x);
    for (let z = 120; z >= -390 - 1e-6; z -= z > -70 && z < 95 ? 1.5 : 5) zs.push(z);
    const Pp = [], C = [], I = [], c = new THREE.Color();
    for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) {
      const x = xs[i], z = zs[j], y = S(x, z), ad = Math.abs(x - xcOf(z));
      const sl = Math.hypot(S(x + 1, z) - S(x - 1, z), S(x, z + 1) - S(x, z - 1)) / 2, n = hash3(i, j, 3);
      Pp.push(x, y, z);
      if (ad < 12) c.set('#cfc3ad'); else if (sl > 0.75) c.set(n < 0.5 ? '#c4bb92' : '#adae7a'); else if (y > 18) c.set(n < 0.5 ? '#8d9a52' : '#a2a868'); else c.set(n < 0.5 ? '#93b25c' : '#a7bf6a');
      C.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + 1, cc = a + xs.length, d = cc + 1; I.push(a, b, cc, b, d, cc); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    const ng = g.toNonIndexed(); ng.computeVertexNormals();
    const m = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1})); m.receiveShadow = true; scene.add(m);
  }
  // ── река: лента вдоль петляющей долины
  {
    const Pp = [], I = []; let n = 0;
    for (let z = 120; z >= -390; z -= 3) { const xc = xcOf(z); Pp.push(xc - 10.5, -0.2, z, xc + 10.5, -0.2, z); if (n) I.push(n - 2, n - 1, n, n - 1, n + 1, n); n += 2; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = add(g, 'water', 0, 0, 0, {cast: false, mat: {water: 1, opacity: 0.88, smooth: true}}); m.renderOrder = 3;
    const r = rnd(5); for (let i = 0; i < 40; i++) { const z = lerp(-60, 90, r()), s = r() < 0.5 ? -1 : 1, x = xcOf(z) + s * (9 + r() * 3); add(blob(0.5 + r() * 0.7, i, 0.25, 1.4, 1.3, 0.6, 1), 'stoneD', x, S(x, z) + 0.1, z, {}); }
  }

  // ── мост: три яруса. Контур: верх ровный, низ — опоры до основания/земли и арки
  const tex = stoneTex(7);
  const tierMats = [];
  TIERS.forEach((T_, k) => {
    const mt = new THREE.MeshStandardMaterial({map: tex, color: '#ffffff', flatShading: true, roughness: 1, emissive: new THREE.Color('#ffcf7a'), emissiveIntensity: 0});
    tierMats.push(mt);
    const foot = (x) => (T_.under && x >= T_.under[0] && x <= T_.under[1] ? T_.y0 : Math.min(T_.y0, S(x, 0) - 1.2, S(x, T_.dep / 2) - 1.2, S(x, -T_.dep / 2) - 1.2));
    const ys = T_.top - T_.ct - T_.span / 2, R = T_.span / 2;
    const bot = []; let x = T_.x0;
    const arches = T_.c.map((c) => [c - R, c + R, c]);
    for (const [a, b, c] of arches) {
      for (; x < a - 1e-6; x += 0.5) bot.push([x, foot(x)]);
      bot.push([a, Math.min(foot(a), ys - 0.05)]); bot.push([a, ys]);
      for (let i = 1; i < 16; i++) { const th = Math.PI - Math.PI * i / 16; bot.push([c + R * Math.cos(th), ys + R * Math.sin(th)]); }
      bot.push([b, ys]); bot.push([b, Math.min(foot(b), ys - 0.05)]); x = b + 0.5;
    }
    for (; x < T_.x1; x += 0.5) bot.push([x, foot(x)]);
    bot.push([T_.x1, foot(T_.x1)]);
    const sh = new THREE.Shape(); sh.moveTo(T_.x0, T_.top); sh.lineTo(T_.x1, T_.top);
    for (let i = bot.length - 1; i >= 0; i--) sh.lineTo(bot[i][0], bot[i][1]);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, {depth: T_.dep, bevelEnabled: false, curveSegments: 4}); geo.translate(0, 0, -T_.dep / 2);
    add(geo, 'stone', 0, 0, 0, {material: mt});
    // карниз-выступ по верху яруса
    if (k < 2) box(T_.x1 - T_.x0, 0.3, T_.dep + 0.24, 'stoneB', (T_.x0 + T_.x1) / 2, T_.top - 0.12, 0, {r: 0.04});
    // торчащие камни (опоры лесов) на опорах
    if (k < 2) for (let i = 0; i < arches.length - 1; i++) {
      const px = (arches[i][1] + arches[i + 1][0]) / 2;
      for (const hy of k === 0 ? [3.2, 6.4] : [13.8, 17.2]) for (const s of [-1, 1]) for (const dx of [-0.7, 0.7]) box(0.38, 0.3, 0.3, 'stoneB', px + dx, hy, s * (T_.dep / 2 + 0.12), {r: 0.03});
    }
  });

  // ── канал: дно, стенки, плиты; на OX0..OX1 передняя стенка снята
  const chMat = new THREE.MeshStandardMaterial({map: tex, color: '#f2e6d4', flatShading: true, roughness: 1});
  const seg = (x0, x1, f) => f(x0, x1, (x0 + x1) / 2, x1 - x0);
  // основание канала за пределами моста (лежит на плато)
  for (const [a, b] of [[XCH0, -82.5], [46.8, XCH1]]) seg(a, b, (x0, x1, xm, L) => box(L, 1.6, 1.5, 'stoneB', xm, CF - 0.8, 0, {r: 0.04}));
  seg(XCH0, XCH1, (x0, x1, xm, L) => { add(new THREE.BoxGeometry(L, CT - CF, 0.45), 'stone', xm, (CF + CT) / 2, -0.525, {material: chMat}); });
  for (const [a, b] of [[XCH0, OX0], [OX1, XCH1]]) seg(a, b, (x0, x1, xm, L) => {
    add(new THREE.BoxGeometry(L, CT - CF, 0.45), 'stone', xm, (CF + CT) / 2, 0.525, {material: chMat});
    box(L, 0.2, 1.7, 'stoneB', xm, CT + 0.1, 0, {r: 0.03});
  });
  // плиты над разрезом (снимаются)
  const lidMat = Kt.M('stoneB').clone(); lidMat.transparent = true;
  const lids = []; for (let i = 0; i < 6; i++) { const m = box(1.96, 0.2, 1.7, 'stoneB', OX0 + 1 + i * 2, CT + 0.1, 0, {r: 0.03, material: lidMat}); lids.push(m); }
  // торцы среза стенки — тот же камень (уже есть у BoxGeometry)

  // ── известь: кольца-слои (светлый/тёмный), растут внутрь от стенок и дна
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const bands = [];
  for (let k = 0; k < NB; k++) {
    // торцы (±x) — полоски-кольца, видимые поверхности — один цвет (иначе стенка мигает светлым/тёмным при каждом новом слое)
    const mS = Kt.M(k % 2 ? 'sin2' : 'sin1'), mP = Kt.M('sinP'), mm = [mS, mS, mP, mP, mP, mP];
    const back = add(unit, 'sinP', (XCH0 + XCH1) / 2, 0, 0, {cast: false, material: mm});
    const fr = [[XCH0, OX0], [OX1, XCH1]].map(([a, b]) => add(unit, 'sinP', (a + b) / 2, 0, 0, {cast: false, material: mm}));
    const fl = add(unit, 'sinP', (XCH0 + XCH1) / 2, 0, 0, {cast: false, material: mm});
    bands.push({back, fr, fl});
  }
  const L = XCH1 - XCH0;
  const setSinter = (th) => {
    bands.forEach((B, k) => {
      const tk = Math.max(0, Math.min(BD, th - k * BD)), on = tk > 0.0005, kd = k * BD;
      const yb = CF + 0.6 * (kd + tk), fy0 = CF + 0.6 * kd;
      B.back.visible = B.fl.visible = on; B.fr.forEach((m) => (m.visible = on));
      if (!on) return;
      B.back.scale.set(L, CT - yb, tk); B.back.position.set((XCH0 + XCH1) / 2, (yb + CT) / 2, -IN + kd + tk / 2);
      B.fr.forEach((m, i) => { const [a, b] = i ? [OX1, XCH1] : [XCH0, OX0]; m.scale.set(b - a, CT - yb, tk); m.position.set((a + b) / 2, (yb + CT) / 2, IN - kd - tk / 2); });
      B.fl.scale.set(L, 0.6 * tk, 2 * (IN - kd)); B.fl.position.set((XCH0 + XCH1) / 2, fy0 + 0.3 * tk, 0);
    });
  };
  // ── вода в канале
  const wMat = Kt.M('water', {water: 1, opacity: 0.8, smooth: true});
  const water = add(unit, 'water', (XCH0 + XCH1) / 2, 0, 0, {material: wMat, cast: false}); water.renderOrder = 4;
  const setWater = (th) => {
    const y0 = CF + 0.6 * th + 0.01, y1 = 24.02, w = 2 * (IN - th - 0.01);
    water.visible = w > 0.01 && y1 > y0 + 0.01;
    water.scale.set(L - 0.2, Math.max(0.001, y1 - y0), Math.max(0.001, w)); water.position.set((XCH0 + XCH1) / 2, (y0 + y1) / 2, 0);
  };
  const streaks = [], leaves = [];
  { const r = rnd(11); for (let i = 0; i < 26; i++) streaks.push({m: box(0.28 + r() * 0.2, 0.006, 0.018, 'white', 0, 0, 0, {r: 0.002, cast: false}), u: r(), z: r() - 0.5});
    for (let i = 0; i < 5; i++) leaves.push({m: add(blob(0.05, i + 30, 0.3, 1.5, 1.4, 0.25, 1, 0), i % 2 ? 'leafO' : 'olive2', 0, 0, 0, {cast: false}), u: i / 5 + r() * 0.1, z: (r() - 0.5)}); }

  // ── лента «49 м»
  const tg = new THREE.PlaneGeometry(0.4, 1); tg.translate(0, 0.5, 0);
  const tape = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({color: '#ffd23a', side: THREE.DoubleSide})); tape.position.set(-27, -0.15, 2.0); tape.renderOrder = 6; scene.add(tape);
  // ── 6-тонный блок на канате
  const blk = new THREE.Group(); scene.add(blk);
  add(new THREE.BoxGeometry(1.0, 0.6, 0.33), 'stone', 0, 0.3, 0, {material: tierMats[0], parent: blk});
  cyl(0.025, 0.025, 30, 'rope', 0, 15.6, 0, {parent: blk, seg: 5, cast: false});
  // ── уровень на плитах
  const lvl = new THREE.Group(); lvl.position.set(-11, CT + 0.2, 0); scene.add(lvl);
  box(6, 0.32, 0.3, 'levelY', 0, 0.17, 0, {parent: lvl, r: 0.04});
  box(1.3, 0.2, 0.06, 'vial', 0, 0.2, 0.17, {parent: lvl, r: 0.03});
  box(0.36, 0.12, 0.04, 'bubble', 0, 0.2, 0.21, {parent: lvl, r: 0.03, cast: false});
  for (const dx of [-0.24, 0.24]) box(0.03, 0.2, 0.04, 'dark', dx, 0.2, 0.215, {parent: lvl, r: 0.005, cast: false});

  // ── деревья: оливы, кипарисы, кусты гарриги
  const avoid = (x, z) => (Math.abs(z) < 6 && x > -115 && x < 80) || Math.abs(x - xcOf(z)) < 13 || [[25, 75], [17, 50], [28, 82], [22, 60]].some(([a, b]) => Math.hypot(x - a, z - b) < 9);
  { const r = rnd(21); let n = 0, m = 0;
    for (let i = 0; i < 2000 && (n < 70 || m < 55); i++) {
      const x = lerp(-150, 120, r()), z = lerp(-90, 95, r()); if (avoid(x, z)) continue;
      const y = S(x, z) - 0.1;
      if (n < 70 && r() < 0.55) { tree(x, y, z, 1.4 + r() * 0.8, 0.9 + r() * 0.5, n + 100, {leafA: 'olive', leafB: 'olive2'}); n++; }
      else if (m < 55) { cyl(0.18, 0.25, 1.2, 'trunk', x, y + 0.5, z, {seg: 6}); add(blob(1.0, m + 300, 0.12, 1.4, 1, 3.4 + r() * 1.5, 1, 1), 'cyp', x, y + 3.6, z, {}); m++; }
    }
    for (let i = 0, k = 0; i < 3000 && k < 160; i++) { const x = lerp(-200, 170, r()), z = lerp(-200, 100, r()); if (avoid(x, z)) continue; add(blob(0.7 + r() * 0.8, k + 500, 0.25, 1.5, 1.2, 0.7, 1.1, 0), k % 3 ? 'scrub' : 'olive', x, S(x, z) + 0.15, z, {}); k++; }
  }

  // ── родник и город Ним с ареной
  { const [sx, sz] = SRC, y = S(sx, sz); const pool = add(new THREE.CylinderGeometry(7, 7, 0.4, 16), 'pool', sx, y + 0.1, sz, {cast: false}); pool.renderOrder = 2; pool.material.fog = false; cyl(7.6, 7.8, 0.6, 'stoneB', sx, y - 0.05, sz, {seg: 16});
    const r = rnd(41); for (let i = 0; i < 9; i++) { const a = r() * 6.28, rr = 10 + r() * 6; tree(sx + Math.cos(a) * rr, S(sx + Math.cos(a) * rr, sz + Math.sin(a) * rr) - 0.1, sz + Math.sin(a) * rr, 2.6, 2.2, 700 + i, {leafA: 'olive', leafB: 'olive2'}); } }
  { const [cx, cz] = CITY, r = rnd(43);
    const ar = new THREE.Group(); ar.position.set(cx - 6, S(cx - 6, cz + 4) - 0.3, cz + 4); ar.scale.set(1.25, 1, 1); scene.add(ar);
    cyl(12, 12.4, 7, 'stone', 0, 3.5, 0, {parent: ar, seg: 24, open: true, mat: {side: THREE.DoubleSide}});
    cyl(7, 7, 0.4, 'sand', 0, 0.4, 0, {parent: ar, seg: 20});
    for (let k = 0; k < 4; k++) cyl(11.6 - k * 1.1, 11.6 - k * 1.1, 0.4, 'stoneD', 0, 1.2 + k * 1.4, 0, {parent: ar, seg: 24, open: true, mat: {side: THREE.DoubleSide}});
    for (let i = 0; i < 26; i++) { const a = r() * 6.28, rr = 18 + r() * 16, x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr * 0.8;
      const g = new THREE.Group(); g.position.set(x, S(x, z) - 0.3, z); g.rotation.y = r() * 3; g.scale.setScalar(0.9 + r() * 0.5); scene.add(g);
      box(5, 3.2, 4, 'wall', 0, 1.6, 0, {parent: g}); const rf = add(new THREE.ConeGeometry(3.8, 1.8, 4), 'roof', 0, 4.1, 0, {parent: g}); rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, 0.8); } }

  // ── трасса: левая (от родника к мосту) и правая (от моста к городу)
  const mkRoute = (pts) => {
    const V = []; for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < 1; s += 0.05) { const x = lerp(pts[i][0], pts[i + 1][0], s), z = lerp(pts[i][1], pts[i + 1][1], s); V.push(new THREE.Vector3(x, 0, z)); }
    V.push(new THREE.Vector3(pts[pts.length - 1][0], 0, pts[pts.length - 1][1]));
    const cv = new THREE.CatmullRomCurve3(V); const sp = cv.getSpacedPoints(160).map((p) => new THREE.Vector3(p.x, S(p.x, p.z) + 1.6, p.z));
    const c2 = new THREE.CatmullRomCurve3(sp); const geo = new THREE.TubeGeometry(c2, 320, 1.4, 6);
    const m = add(geo, 'route', 0, 0, 0, {cast: false, mat: {emissive: 1, ei: 0.3}}); m.material.fog = false; m.material.transparent = true; return {m, c: c2, n: geo.index.count};
  };
  const RL = mkRoute(ROUTE_L), RR = mkRoute(ROUTE_R);
  const dropM = add(blob(3.2, 9, 0.1, 1.2, 1, 1, 1, 1), 'white', 0, 0, 0, {cast: false, mat: {emissive: 1, ei: 0.5}}); dropM.material.fog = false;
  const BRIDGE = new THREE.LineCurve3(new THREE.Vector3(XCH0, CT + 1.6, 0), new THREE.Vector3(XCH1, CT + 1.6, 0));

  const clouds = [cloud(sky, -120, 70, -430, 10, 61), cloud(sky, 40, 85, -460, 12, 62), cloud(sky, 160, 60, -400, 9, 63), cloud(sky, -200, 90, -300, 10, 64), cloud(sky, 230, 80, -250, 9, 65)];

  const animate = (q) => {
    const t = q.t;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.5 + 0.1 * i); });
    const th = Math.max(0, Math.min(NB * BD, q.sinter ?? 0.03));
    setSinter(th); setWater(th);
    const fl = q.flow ?? 0, wTop = 24.02, w = IN - th - 0.03;
    streaks.forEach((s, i) => { const u = ((s.u + t * 0.12 * (0.4 + 0.6 * fl)) % 1 + 1) % 1; s.m.position.set(OX0 - 3 + u * (OX1 - OX0 + 6), wTop + 0.008, s.z * 2 * Math.max(0, w - 0.05)); s.m.visible = fl > 0.3 && w > 0.06; });
    leaves.forEach((s) => { const u = ((s.u + t * 0.07 * (0.4 + 0.6 * fl)) % 1 + 1) % 1; s.m.position.set(OX0 - 3 + u * (OX1 - OX0 + 6), wTop + 0.012, s.z * 1.2 * Math.max(0, w - 0.06)); s.m.rotation.y = u * 4; s.m.visible = fl > 0.3 && w > 0.08; });
    // плиты над разрезом
    const ld = q.lid ?? 1; lidMat.opacity = 1 - sm((ld - 0.4) / 0.6); lidMat.depthWrite = ld < 0.5;
    lids.forEach((m, i) => { const u = sm(ld * 1.3 - i * 0.06); m.position.y = CT + 0.1 + u * 3; m.rotation.z = u * 0.25 * (i % 2 ? 1 : -1); m.visible = ld < 0.999; });
    // подсветка ярусов
    const tr = q.tier ?? 0; tierMats.forEach((m, k) => { m.emissiveIntensity = 0.28 * Math.max(0, 1 - Math.abs(tr - (k + 0.6)) * 1.6) * (tr > 0.05 ? 1 : 0); });
    const tp = q.tape ?? 0; tape.visible = tp > 0.005; tape.scale.y = Math.max(0.001, (CT + 0.35) * sm(tp));
    const bk = q.block ?? 1; blk.position.set(6, 11.05 + 6 * (1 - sm(bk)), 1.31); blk.visible = true;
    blk.children[1].visible = bk < 0.995; blk.children[1].scale.y = 1;
    const lv = q.level ?? 0; lvl.visible = lv > 0.01; lvl.scale.set(Math.max(0.01, sm(lv)), 1, 1);
    const rt = q.route ?? 0, a = sm(rt / 0.5), b = sm((rt - 0.5) / 0.5);
    const ro = q.ro ?? 1; RL.m.material.opacity = ro;
    RL.m.visible = a > 0.002 && ro > 0.01; RL.m.geometry.setDrawRange(0, Math.floor(RL.n * a / 6) * 6);
    RR.m.visible = b > 0.002 && ro > 0.01; RR.m.geometry.setDrawRange(0, Math.floor(RR.n * b / 6) * 6);
    const dr = q.drop ?? -1; dropM.visible = dr > 0 && dr < 1;
    if (dropM.visible) { const p = dr < 0.42 ? RL.c.getPointAt(dr / 0.42) : dr < 0.58 ? BRIDGE.getPointAt((dr - 0.42) / 0.16) : RR.c.getPointAt((dr - 0.58) / 0.42); dropM.position.copy(p).y += 2.6; dropM.scale.setScalar(Math.max(0.01, sm(Math.min(dr, 1 - dr) / 0.03))); }
  };
  animate({t: 0});
  return {animate, T, wins: Kt.wins, lamps: Kt.lamps};
}
