// @ts-nocheck
// Мир «Топ-5 самых глубоких бассейнов» (02.12, копия metroglub): один разрез земли, пять шахт-бассейнов слева направо всё глубже.
// 1 ед. = 2 м. Deep Station 36 м, Y-40 42 м (стеклянный тоннель), Deepspot 45,45 м (пещеры), DiveHub 46 м, Deep Dive Dubai 60 м (затонувший город).
// Над каждой шахтой — зал бассейна «в разрезе» (стены, крыша, флаг страны). Справа от №1 — дом в 20 этажей (60 м) для масштаба.
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeKit, cutFace, ground, hills, rnd, sm, lerp, vnoise} from '../kit';

export function S(x, z) {
  return 0.05 * Math.sin(x * 0.9 + z * 0.6) * sm((-z - 7) / 3) + 0.9 * sm((-z - 12) / 12);
}
const BOT = -52;
const B = [
  (x) => S(x, 0),
  (x) => S(x, 0) - 0.35,
  (x) => -1.6 - 0.15 * Math.sin(x * 0.7),
  (x) => -5.0 + 0.4 * Math.sin(x * 0.35 + 1),
  (x) => -10.5 + 0.5 * Math.sin(x * 0.28 + 2),
  (x) => -17.5 + 0.6 * Math.sin(x * 0.22),
  (x) => -25.0 + 0.7 * Math.sin(x * 0.2 + 1),
  (x) => -33.0 + 0.6 * Math.sin(x * 0.25 + 2),
  () => BOT,
];
const LAYERS = ['grass', 'soil', 'clay', 'sandstone', 'limestone', 'marl', 'granite', 'basalt'];
const SP = 12, TOPY = 0.09;
// бассейны: x оси шахты, глубина (ед.), ширина шахты
export const PL = [
  {x: -2 * SP, D: 18, W: 5},       // 5 Deep Station
  {x: -1 * SP, D: 21, W: 5},       // 4 Y-40
  {x: 0, D: 22.73, W: 5.4},        // 3 Deepspot
  {x: 1 * SP, D: 23, W: 5},        // 2 DiveHub
  {x: 2 * SP, D: 30, W: 7},        // 1 Deep Dive Dubai
];
const TWX = PL[4].x + 8.6, TWH = 30;
const P1 = PL[4], P4 = PL[1], P3 = PL[2], P2 = PL[3], P5 = PL[0];
const bot = (p) => TOPY - p.D;

const camFor = (p) => { const d = (p.D + 9) / 0.72; return {pos: [p.x + 0.8, -p.D / 2 + 1.6, d], look: [p.x + 0.4, -p.D / 2 + 0.6, 0], fov: 40}; };
export const T = {
  r5: [P5.x - P5.W / 2 - 0.9, -P5.D * 0.5, 0.1], r4: [P4.x - P4.W / 2 - 0.9, -P4.D * 0.5, 0.1], r3: [P3.x - P3.W / 2 - 0.9, -P3.D * 0.5, 0.1],
  r2: [P2.x - P2.W / 2 - 0.9, -P2.D * 0.5, 0.1], r1: [P1.x - P1.W / 2 - 0.9, -P1.D * 0.5, 0.1],
  w5: [P5.x + 1, -P5.D * 0.4, 0.1], w4: [P4.x + 1.2, -P4.D * 0.7, 0.1], w1: [P1.x + 1.5, -P1.D * 0.35, 0.1],
  rec5: [P5.x + P5.W / 2 - 0.4, bot(P5) + 0.75, 0.1], tun4: [P4.x + 0.6, -4.5, 0.1], cave3: [P3.x - P3.W / 2 - 0.6, -13.2, 0.1],
  cmp2: [P2.x + P2.W / 2 - 0.3, bot(P2) + 0.1, 0.1], b2: [P2.x, bot(P2) + 0.6, 0.1],
  house1: [P1.x - 2.2, bot(P1) + 2.4, 0.3], shelf1: [P1.x + 0.35, bot(P1) + 1.6, 0.3], table1: [P1.x + 2.4, bot(P1) + 1.0, 0.3],
  tw: [TWX - 1.4, TWH * 0.6, -1.6], hall1: [P1.x, 2.2, -2],
};
export const CAMS = {
  hook: {pos: [P1.x + 4.2, 0.4, 82], look: [P1.x + 4.2, -0.4, 0], fov: 40},
  hook1b: {pos: [P1.x + 3.6, -0.8, 76], look: [P1.x + 3.2, -1.4, 0], fov: 40},
  wide: {pos: [8, -12, 86], look: [8, -14, 0], fov: 40},
  p5: camFor(P5), p4: camFor(P4), p3: camFor(P3), p2: camFor(P2), p1: camFor(P1),
  p5b: {...camFor(P5), pos: [P5.x + 0.4, -P5.D / 2 - 1.0, (P5.D + 6) / 0.72], look: [P5.x + 0.4, -P5.D / 2 - 2.0, 0]},
  p4close: {pos: [P4.x + 0.6, -4.2, 22], look: [P4.x + 0.3, -5.0, 0], fov: 40},
  p32: {pos: [(P3.x + P2.x) / 2, -P2.D / 2 + 0.2, 52], look: [(P3.x + P2.x) / 2, -P2.D / 2 - 0.8, 0], fov: 40},
  p1city: {pos: [P1.x + 0.4, bot(P1) + 3.6, 19], look: [P1.x + 0.2, bot(P1) + 2.2, 0], fov: 40},
  cover: {pos: [P1.x - 3, -12, 70], look: [P1.x - 3, -14.5, 0], fov: 40},
};

export function build(scene, sky) {
  const K = makeKit(scene, {grass: '#8fb862', soil: '#7d5a44', clay: '#c98a5c', sandstone: '#e2c08a', limestone: '#d8d2c0', marl: '#b8a58a', granite: '#9a98a6', basalt: '#6e6878',
    bA: '#c9c2b6', bB: '#9fa6b2', bC: '#e0c49a', bD: '#b9c4cc', bE: '#c98f6e', glassDark: '#46576a', quayD: '#8f897e', hallW: '#efe7d8', deck: '#d9d4c8',
    roofA: '#c8573e', roofB: '#4d7fa8', roofC: '#6f8f5a', roofD: '#8a6aa0', roofE: '#d8a24a', houseS: '#a9b8c0', houseT: '#8fa4ae', bookA: '#c8483a', bookB: '#e6a03c', bookC: '#4d8fb0', felt: '#3f8a5a'});
  const {add, box, cyl, blob, tree, cloud} = K;
  const X0 = -46, X1 = 48, Z0 = -34;
  cutFace(K, LAYERS, (k, x) => B[k](x), X0, X1, []);
  ground(K, S, 'grass', X0, X1, Z0);
  hills(K, 'hillMid', -33.5, -64, (x, z) => S(x, -34) - 0.3 + 7 * sm((-z - 34) / 26) * (0.55 + 0.45 * Math.sin(x * 0.07 + 0.8)) + 0.8 * vnoise(x * 0.15, 0, z * 0.15), 3);
  hills(K, 'hillFar', -60, -150, (x, z) => 3 + 14 * sm((-z - 60) / 50) * (0.55 + 0.45 * Math.sin(x * 0.045 + 2.5)) + 1.6 * vnoise(x * 0.08, 3, z * 0.08), 5);

  // камни по слоям (в стороне от шахт)
  {
    const r = rnd(29), near = (x, y) => PL.some((p) => Math.abs(x - p.x) < p.W / 2 + 1.8 && y > -p.D - 1.5);
    for (let i = 0, n = 0; i < 3000 && n < 80; i++) {
      const x = lerp(-34, 34, r()), y = lerp(-35, -1.8, r()), rr = 0.3 + r() * 0.35 * (1 + -y / 40);
      if (near(x, y)) continue;
      const role = y > -10.5 ? 'stone' : y > -25 ? 'granite' : 'basalt';
      add(blob(rr, n * 2.3 + 1, 0.28, 1.3, 1.4, 0.75, 0.45), role, x, y, 0.02, {cast: false, rot: [0, 0, r() * 3]}); n++;
    }
  }

  const flat = (w, h, color, x, y, z, ro = 4, parent = scene) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), color.isMaterial ? color : new THREE.MeshBasicMaterial({color})); m.position.set(x, y, z); m.renderOrder = ro; parent.add(m); return m; };
  // вода: градиент от бирюзы у поверхности к тёмной синеве у дна; плоскость растёт от дна
  const waterGeo = (D) => { const g = new THREE.PlaneGeometry(1, 1, 1, 8); g.translate(0, 0.5, 0); const p = g.attributes.position, c = [];
    for (let i = 0; i < p.count; i++) { const u = p.getY(i); const a = new THREE.Color('#1d4f86'), b = new THREE.Color('#5cc3dc'); a.lerp(b, Math.pow(u, 1.3)); c.push(a.r, a.g, a.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; };
  const bubG = new THREE.IcosahedronGeometry(0.13, 0), bubM = new THREE.MeshBasicMaterial({color: '#e8f8fc', transparent: true, opacity: 0.75});
  const roofs = ['roofA', 'roofB', 'roofC', 'roofD', 'roofE'];

  // ── бассейны
  const pools = PL.map((p, i) => {
    const o = {}, by = bot(p), x = p.x;
    // облицовка шахты: бетон по краю, светлая плитка внутри, метки каждые 10 м
    flat(p.W + 0.7, p.D + 0.35, '#a9a49a', x, TOPY - (p.D + 0.35) / 2, 0.03, 3);
    flat(p.W, p.D, '#bfd3d9', x, TOPY - p.D / 2, 0.035, 4);
    for (let m = 5; m < p.D; m += 5) flat(p.W, 0.09, '#9fb4bc', x, TOPY - m, 0.038, 4);
    const wm = new THREE.MeshBasicMaterial({vertexColors: true});
    const water = new THREE.Mesh(waterGeo(p.D), wm); water.scale.x = p.W; water.position.set(x, by, 0.045); water.renderOrder = 5; scene.add(water);
    const line = flat(p.W, 0.12, '#bfeef5', x, 0, 0.05, 6);
    const bubs = []; for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(bubG, bubM); m.renderOrder = 7; scene.add(m); bubs.push(m); }
    o.set = (w, t) => {
      w = Math.max(0, Math.min(1, w)); const h = Math.max(0.001, p.D * w), top = by + h;
      water.scale.y = h; water.visible = w > 0.002; line.visible = w > 0.01; line.position.y = top - 0.06;
      bubs.forEach((m, k) => { const r = (k * 0.618) % 1, y = by + 0.5 + ((t * 0.55 + r * p.D) % (p.D - 0.8)); m.position.set(x - p.W / 2 + 0.6 + r * (p.W - 1.2) + 0.15 * Math.sin(t * 1.3 + k), y, 0.07); m.visible = w > 0.05 && y < top - 0.35; });
    };
    // зал бассейна над шахтой (стены, крыша, окна), бортик с проёмом, гладь воды сверху
    { const HW = p.W + 4.4, HH = 3.4, HZ = 6.5, y0 = TOPY;
      box(HW, HH, 0.3, 'hallW', x, y0 + HH / 2, -HZ, {r: 0.04});
      for (const s of [-1, 1]) box(0.3, HH, HZ, 'hallW', x + s * HW / 2, y0 + HH / 2, -HZ / 2, {r: 0.04});
      box(HW + 0.6, 0.3, HZ + 0.4, roofs[i], x, y0 + HH + 0.15, -HZ / 2 - 0.1, {r: 0.05});
      box(HW - 0.8, 0.9, 0.06, 'glass', x, y0 + 2.2, -HZ + 0.2, {r: 0.02, cast: false, mat: {emissive: 1, ei: 0.5, win: true}});
      const PZ = 4.2, dt = 0.18;
      box((HW - p.W) / 2, dt, HZ, 'deck', x - p.W / 2 - (HW - p.W) / 4, y0 + dt / 2 - 0.02, -HZ / 2, {r: 0.02, cast: false});
      box((HW - p.W) / 2, dt, HZ, 'deck', x + p.W / 2 + (HW - p.W) / 4, y0 + dt / 2 - 0.02, -HZ / 2, {r: 0.02, cast: false});
      box(p.W, dt, HZ - PZ, 'deck', x, y0 + dt / 2 - 0.02, -PZ - (HZ - PZ) / 2, {r: 0.02, cast: false});
      const surf = new THREE.Mesh(new THREE.PlaneGeometry(p.W, PZ), new THREE.MeshBasicMaterial({color: '#6fcbe0'})); surf.rotation.x = -Math.PI / 2; surf.position.set(x, y0 + 0.04, -PZ / 2); scene.add(surf);
      o.surf = surf;
      // лампы под крышей
      for (const dx of [-p.W / 3, p.W / 3]) box(0.7, 0.1, 0.3, 'lamp', x + dx, y0 + HH - 0.12, -3, {r: 0.02, cast: false, mat: {emissive: 1, ei: 1.0}});
      // флаг на крыше
      const fg = new THREE.Group(); fg.position.set(x + HW / 2 - 1.2, y0 + HH + 0.3, -HZ + 0.6); scene.add(fg);
      cyl(0.04, 0.04, 2.2, 'metal', 0, 1.1, 0, {parent: fg, cast: false});
      const F = (w, h, c, fx, fy, fz = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({color: c, side: THREE.DoubleSide})); m.position.set(0.05 + fx, 1.75 + fy, fz); fg.add(m); return m; };
      const fw = 1.2, fh = 0.8;
      if (i === 0) { F(fw, fh, '#f6f3ee', fw / 2, 0); const d = new THREE.Mesh(new THREE.CircleGeometry(0.2, 16, 0, Math.PI), new THREE.MeshLambertMaterial({color: '#c8323a', side: THREE.DoubleSide})); d.position.set(0.05 + fw / 2, 1.75, 0.06); fg.add(d);
        const d2 = new THREE.Mesh(new THREE.CircleGeometry(0.2, 16, Math.PI, Math.PI), new THREE.MeshLambertMaterial({color: '#2a4f9a', side: THREE.DoubleSide})); d2.position.set(0.05 + fw / 2, 1.75, 0.06); fg.add(d2); }
      if (i === 1) { F(fw / 3, fh, '#2f8a4a', fw / 6, 0); F(fw / 3, fh, '#f6f3ee', fw / 2, 0); F(fw / 3, fh, '#c8323a', fw * 5 / 6, 0); }
      if (i === 2) { F(fw, fh / 2, '#f6f3ee', fw / 2, fh / 4); F(fw, fh / 2, '#c8323a', fw / 2, -fh / 4); }
      if (i === 3) { F(fw, fh, '#d0302c', fw / 2, 0); const st = new THREE.Mesh(new THREE.CircleGeometry(0.13, 5), new THREE.MeshLambertMaterial({color: '#f6d03a', side: THREE.DoubleSide})); st.position.set(0.05 + 0.25, 1.75 + 0.2, 0.06); fg.add(st); }
      if (i === 4) { F(fw * 0.28, fh, '#c8323a', fw * 0.14, 0); F(fw * 0.72, fh / 3, '#2f8a4a', fw * 0.64, fh / 3); F(fw * 0.72, fh / 3, '#f6f3ee', fw * 0.64, 0); F(fw * 0.72, fh / 3, '#2a2a2e', fw * 0.64, -fh / 3); }
    }
    return o;
  });

  // жёлтые рулетки глубины слева от шахт
  const rulers = PL.map((p) => { const g = new THREE.BoxGeometry(0.16, 1, 0.04); g.translate(0, -0.5, 0); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: '#f2c230'})); m.position.set(p.x - p.W / 2 - 0.9, TOPY, 0.05); m.renderOrder = 5; scene.add(m);
    const tip = box(0.6, 0.09, 0.04, 'jarA', p.x - p.W / 2 - 0.9, 0, 0.06, {cast: false, mat: {emissive: 1, ei: 0.4}}); return [m, tip, p.D]; });

  // красная пунктирная линия (растёт слева направо)
  const dashLine = (x0, x1, y, z = 0.09) => { const g = new THREE.Group(); g.position.set(x0, y, z); scene.add(g); const L = x1 - x0, n = Math.round(L / 0.5);
    const mt = new THREE.MeshBasicMaterial({color: '#d8403a'}); const segs = [];
    for (let k = 0; k < n; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.1), mt); m.position.x = (k + 0.5) * L / n; m.renderOrder = 8; g.add(m); segs.push([m, (k + 0.5) / n]); }
    return (p) => segs.forEach(([m, u]) => { m.visible = u < p; }); };
  const recLine = dashLine(P5.x - P5.W / 2 - 0.3, P5.x + P5.W / 2 + 0.3, TOPY - 17.25);
  const cmpLine = dashLine(P3.x - P3.W / 2, P2.x + P2.W / 2 + 0.3, bot(P3));

  // Y-40: стеклянный тоннель поперёк шахты, вход из бокового коридора в породе
  const tun = new THREE.Group(); tun.position.set(P4.x - P4.W / 2 - 1.2, -4.5, 0); scene.add(tun);
  { const L = P4.W + 1.6;
    const cor = flat(1.4, 1.5, '#4a4038', -0.2, 0, 0.06, 6, tun);
    const air = flat(L, 1.3, '#c4ebf3', L / 2 + 0.5, 0, 0.08, 8, tun);
    const fl = flat(L, 0.14, '#8d969e', L / 2 + 0.5, -0.6, 0.09, 9, tun);
    const ribs = []; for (let k = 0; k <= 6; k++) ribs.push(flat(0.07, 1.36, '#7f8c96', 0.5 + k * L / 6, 0, 0.1, 9, tun));
    flat(L, 0.07, '#7f8c96', L / 2 + 0.5, 0.65, 0.1, 9, tun);
    o_tun = (p) => { p = Math.max(0, Math.min(1, p)); tun.visible = p > 0.005; tun.scale.x = Math.max(0.001, p); };
  }
  var o_tun;

  // Deepspot: подводные пещеры — тёмные ниши в стенах шахты
  const caves = [];
  { const r = rnd(7); const spots = [[-1, -11.5, 1.3], [-1, -14.2, 1.0], [1, -16.5, 1.2], [1, -9.6, 0.9], [-1, -18.6, 0.8]];
    spots.forEach(([s, y, rr], k) => { const g = new THREE.Group(); g.position.set(P3.x + s * (P3.W / 2 - 0.1), y, 0.06); scene.add(g);
      const m = new THREE.Mesh(new THREE.CircleGeometry(rr, 9), new THREE.MeshBasicMaterial({color: '#173a5c'})); m.scale.set(1.25, 0.8, 1); m.renderOrder = 6; g.add(m);
      const rim = new THREE.Mesh(new THREE.RingGeometry(rr * 0.95, rr * 1.12, 9), new THREE.MeshBasicMaterial({color: '#8a7f72'})); rim.scale.set(1.25, 0.8, 1); rim.position.z = 0.005; rim.renderOrder = 7; g.add(rim);
      caves.push([g, k / spots.length]); }); }

  // Дубай: затонувший город на дне
  const cityLamps = [];
  { const y0 = bot(P1), x = P1.x, z = 0.3;
    // дом-квартира: фасад, окна, дверь, балкон
    box(2.6, 3.4, 0.5, 'houseS', x - 2.2, y0 + 1.7, z, {r: 0.04, cast: false});
    box(2.8, 0.2, 0.6, 'quayD', x - 2.2, y0 + 3.5, z, {r: 0.03, cast: false});
    for (const [dx, dy] of [[-0.6, 2.5], [0.6, 2.5], [0.6, 1.1]]) cityLamps.push(box(0.6, 0.7, 0.06, 'lamp', x - 2.2 + dx, y0 + dy, z + 0.27, {r: 0.02, cast: false, mat: {emissive: 1, ei: 1.2}}));
    box(0.55, 1.1, 0.06, 'door', x - 2.8, y0 + 0.55, z + 0.27, {r: 0.02, cast: false});
    box(1.6, 0.1, 0.4, 'metal', x - 2.2, y0 + 1.95, z + 0.4, {r: 0.02, cast: false});
    // книжный шкаф
    box(1.3, 2.2, 0.45, 'woodDark', x + 0.35, y0 + 1.1, z, {r: 0.03, cast: false});
    const bk = ['bookA', 'bookB', 'bookC', 'white'];
    for (let row = 0; row < 3; row++) for (let k = 0; k < 6; k++) box(0.15, 0.48 - (k % 3) * 0.06, 0.08, bk[(k + row) % 4], x + 0.35 - 0.48 + k * 0.19, y0 + 0.5 + row * 0.66 - (k % 3) * 0.03, z + 0.24, {r: 0.01, cast: false});
    // бильярдный стол
    box(1.9, 0.18, 0.7, 'woodDark', x + 2.4, y0 + 0.95, z, {r: 0.04, cast: false});
    box(1.7, 0.06, 0.55, 'felt', x + 2.4, y0 + 1.06, z, {r: 0.02, cast: false});
    for (const dx of [-0.8, 0.8]) box(0.14, 0.86, 0.14, 'woodDark', x + 2.4 + dx, y0 + 0.45, z + 0.15, {r: 0.02, cast: false});
    for (const [dx, c] of [[-0.3, 'bookA'], [0.1, 'white'], [0.4, 'bookB']]) cyl(0.06, 0.06, 0.08, c, x + 2.4 + dx, y0 + 1.13, z + 0.1, {cast: false, rot: [Math.PI / 2, 0, 0]});
    // фонарь
    cyl(0.05, 0.06, 2.6, 'dark', x + 1.4, y0 + 1.3, z, {cast: false});
    cityLamps.push(box(0.3, 0.3, 0.3, 'lamp', x + 1.4, y0 + 2.7, z, {r: 0.05, cast: false, mat: {emissive: 1, ei: 1.5}}));
  }
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(P1.W, 5), new THREE.MeshBasicMaterial({color: '#ffe7a8', transparent: true, opacity: 0, depthWrite: false}));
  glow.position.set(P1.x, bot(P1) + 2.5, 0.06); glow.renderOrder = 6; scene.add(glow);

  // ── город на заднем плане
  const winG = [];
  const bands = (w, d, x, z, y0, y1, step) => { for (let y = y0 + 0.8; y < y1 - 0.4; y += step) { const g1 = new THREE.BoxGeometry(w + 0.12, 0.32, d + 0.12); g1.translate(x, y, z); winG.push(g1); } };
  const tower = (x, z, w, d, h, role) => { const y0 = S(x, z) - 0.1; box(w, h, d, role, x, y0 + h / 2, z, {r: 0.05}); bands(w, d, x, z, y0, y0 + h, 1.0); box(w + 0.15, 0.25, d + 0.15, 'quayD', x, y0 + h + 0.12, z, {cast: false}); };
  { const r = rnd(61), roles = ['bA', 'bB', 'bC', 'bD', 'bE'];
    for (let i = 0; i < 22; i++) { const x = -34 + i * 3.2 + r() * 0.8, z = -11 - r() * 3 - (i % 3) * 3.5; if (Math.abs(x - TWX) < 4 && z > -15) continue; tower(x, z, 1.8 + r() * 1.2, 1.8 + r() * 1.2, 3 + r() * 6, roles[i % 5]); }
    for (let i = 0; i < 16; i++) { const x = -36 + i * 4.6 + r() * 1.5, z = -22 - r() * 6; tower(x, z, 2.4 + r() * 1.5, 2.4 + r() * 1.5, 6 + r() * 10, roles[(i + 2) % 5]); } }
  // дом 20 этажей (60 м): растёт параметром tw
  const twG = new THREE.Group(); twG.position.set(TWX, S(TWX, -2) - 0.05, -2); scene.add(twG);
  { const w = 3.4; box(w, TWH, w, 'bC', 0, TWH / 2, 0, {parent: twG, r: 0.06});
    const wg = []; for (let k = 0; k < 20; k++) { const g1 = new THREE.BoxGeometry(w + 0.12, 0.5, w + 0.12); g1.translate(0, k * 1.5 + 0.85, 0); wg.push(g1); }
    add(mergeGeometries(wg), 'glassDark', 0, 0, 0, {parent: twG, cast: false}); box(w + 0.2, 0.3, w + 0.2, 'quayD', 0, TWH + 0.15, 0, {parent: twG, cast: false}); }
  { const g = mergeGeometries(winG); add(g, 'glassDark', 0, 0, 0, {cast: false}); }
  for (const x of [-30, -18, -6, 6, 18, -40, 40]) tree(x, S(x, -8) - 0.05, -8, 1.5, 0.7, Math.round(x * 7 + 60));
  const clouds = [cloud(sky, -8, 16, -26, 1.8, 51), cloud(sky, 9, 22, -34, 2.1, 52), cloud(sky, 18, 13, -20, 1.2, 53), cloud(sky, -18, 20, -40, 2.4, 54), cloud(sky, 26, 34, -38, 2.0, 55)];

  // q: w5..w1 — вода (0..1); rl1 — рулетка Дубая; tw — дом 20 этажей; rec — линия рекорда 2004; gt — тоннель Y-40; cv — пещеры; cmp — сравнение 3/2; city — свет на дне; t — секунды
  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.18 + 0.05 * i); });
    const ws = [q.w5 ?? 0, q.w4 ?? 0, q.w3 ?? 0, q.w2 ?? 0, q.w1 ?? 0];
    pools.forEach((o, i) => o.set(ws[i], t));
    const rs = [ws[0], ws[1], ws[2], ws[3], q.rl1 ?? 0];
    rulers.forEach(([m, tip, D], i) => { const p = Math.max(0, Math.min(1, rs[i])); m.scale.y = Math.max(0.001, D * p); m.visible = tip.visible = p > 0.01; tip.position.y = TOPY - D * p; });
    const tw = Math.max(0, Math.min(1, q.tw ?? 1)); twG.visible = tw > 0.005; twG.scale.set(1, Math.max(0.001, tw), 1);
    recLine(q.rec ?? 0); cmpLine(q.cmp ?? 0); o_tun(q.gt ?? 0);
    const cv = Math.max(0, Math.min(1, q.cv ?? 0)); caves.forEach(([g, u]) => { const s = sm((cv - u * 0.6) / 0.4); g.visible = s > 0.01; g.scale.setScalar(Math.max(0.001, s)); });
    const city = Math.max(0, Math.min(1, q.city ?? 0)); cityLamps.forEach((m) => { m.material.emissiveIntensity = (m.material.userData.base ?? 1) * (0.15 + 0.85 * city); }); glow.visible = false;
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
