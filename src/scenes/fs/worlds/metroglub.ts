// @ts-nocheck
// Мир «Топ-5 самых глубоких станций метро» (30.11, копия glub): один разрез земли под городом, пять станций слева направо всё глубже.
// 1 ед. = 4 м. Портленд 79 м (лифты), Парк Победы 84 м, Адмиралтейская 86 м, Арсенальная 105,5 м, Хунъяньцунь 116 м.
// Эскалатор — крутой наклонный ход (по горизонтали сжат), внизу зал с колоннами, тоннели и поезд (поезд обрезается краями тоннеля, не выпрыгивает).
// Справа от №1 — небоскрёб высотой 116 м (29 ед.) для масштаба: «глубже, чем он высокий».
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeKit, cutFace, ground, hills, rnd, sm, lerp, vnoise} from '../kit';

export function S(x, z) {
  return 0.05 * Math.sin(x * 0.9 + z * 0.6) * sm((-z - 1.5) / 3) + 0.9 * sm((-z - 10) / 12);
}
const BOT = -54;
const B = [
  (x) => S(x, 0),
  (x) => S(x, 0) - 0.35,
  (x) => -1.6 - 0.15 * Math.sin(x * 0.7),
  (x) => -5.0 + 0.4 * Math.sin(x * 0.35 + 1),
  (x) => -10.5 + 0.5 * Math.sin(x * 0.28 + 2),
  (x) => -17.5 + 0.6 * Math.sin(x * 0.22),
  (x) => -25.0 + 0.7 * Math.sin(x * 0.2 + 1),
  (x) => -32.0 + 0.6 * Math.sin(x * 0.25 + 2),
  () => BOT,
];
const LAYERS = ['grass', 'soil', 'clay', 'sandstone', 'limestone', 'marl', 'granite', 'basalt'];
// станции: x ствола (верх эскалатора), глубина пола зала (ед.)
const SP = 7.5;
export const ST = [
  {x: -2 * SP, y: -19.75, lift: true},  // 5 Портленд
  {x: -1 * SP, y: -21.0},               // 4 Парк Победы
  {x: 0, y: -21.5},                     // 3 Адмиралтейская
  {x: 1 * SP, y: -26.4},                // 2 Арсенальная
  {x: 2 * SP, y: -29.0},                // 1 Хунъяньцунь
];
const ESC = 2.6;   // сдвиг низа эскалатора вправо
const hallX = (s) => s.x + (s.lift ? 1.8 : ESC + 1.6);
const TWX = ST[4].x + 4.6, TWH = 29;

const camFor = (s, k = 0) => { const d = (-s.y + 6) / 0.72; return {pos: [hallX(s) - 0.6 + k, s.y / 2 + 0.6, d], look: [hallX(s) - 1.2, s.y / 2 - 0.4, 0], fov: 40}; };
export const T = {
  h5: [hallX(ST[0]), ST[0].y + 1.0, 0.1], h4: [hallX(ST[1]), ST[1].y + 1.0, 0.1], h3: [hallX(ST[2]), ST[2].y + 1.0, 0.1], h2: [hallX(ST[3]), ST[3].y + 1.0, 0.1], h1: [hallX(ST[4]), ST[4].y + 1.0, 0.1],
  lift5: [ST[0].x, ST[0].y / 2, 0.1], esc4: [ST[1].x + ESC * 0.5, ST[1].y * 0.5, 0.1],
  r5: [ST[0].x - 0.9, ST[0].y * 0.55, 0.1], r4: [ST[1].x - 0.9, ST[1].y * 0.55, 0.1], r3: [ST[2].x - 0.9, ST[2].y * 0.55, 0.1], r2: [ST[3].x - 0.9, ST[3].y * 0.55, 0.1], r1: [ST[4].x - 0.9, ST[4].y * 0.55, 0.1],
  tw: [TWX - 1.2, TWH * 0.62, -1.4], rock1: [ST[4].x + ESC + 3.2, ST[4].y + 3.2, 0.05],
};
export const CAMS = {
  hook: {pos: [hallX(ST[4]) + 0.4, ST[4].y + 1.6, 11], look: [hallX(ST[4]) - 0.4, ST[4].y + 0.6, 0], fov: 40},
  hook2: {pos: [ST[4].x + 1.0, 0.5, 86], look: [ST[4].x + 2.0, 0.0, 0], fov: 40},
  p5: camFor(ST[0]), p4: camFor(ST[1]), p3: camFor(ST[2]), p2: camFor(ST[3]), p1: camFor(ST[4]),
  p1close: {pos: [hallX(ST[4]) + 0.2, ST[4].y + 2.6, 17], look: [hallX(ST[4]) - 0.8, ST[4].y + 1.0, 0], fov: 40},
  wide: {pos: [2.5, -11.5, 90], look: [2.5, -13.5, 0], fov: 40},
  cover: {pos: [6.5, -8, 66], look: [6.5, -11.5, 0], fov: 40},
};

export function build(scene, sky) {
  const K = makeKit(scene, {grass: '#8fb862', soil: '#7d5a44', clay: '#c98a5c', sandstone: '#e2c08a', limestone: '#d8d2c0', marl: '#b8a58a', granite: '#9a98a6', basalt: '#6e6878',
    hall: '#e9dcc0', col: '#c9b48e', bA: '#c9c2b6', bB: '#9fa6b2', bC: '#d7b48e', bD: '#b9c4cc', bE: '#c98f6e', glassDark: '#46576a', car: '#4d8fb0', carR: '#c8483a', asphalt: '#8a8c90', quayD: '#8f897e'});
  const {add, box, cyl, blob, tree, cloud} = K;
  const X0 = -95, X1 = 95, Z0 = -34;
  cutFace(K, LAYERS, (k, x) => B[k](x), X0, X1, []);
  ground(K, S, 'grass', X0, X1, Z0);
  hills(K, 'hillMid', -33.5, -64, (x, z) => S(x, -34) - 0.3 + 7 * sm((-z - 34) / 26) * (0.55 + 0.45 * Math.sin(x * 0.07 + 0.8)) + 0.8 * vnoise(x * 0.15, 0, z * 0.15), 3);
  hills(K, 'hillFar', -60, -150, (x, z) => 3 + 14 * sm((-z - 60) / 50) * (0.55 + 0.45 * Math.sin(x * 0.045 + 2.5)) + 1.6 * vnoise(x * 0.08, 3, z * 0.08), 5);
  // улица вдоль среза
  box(190, 0.06, 2.2, 'asphalt', 0, S(0, -2.6) + 0.06, -2.6, {r: 0.02, cast: false, recv: true});

  // камни по слоям (в стороне от стволов и залов)
  {
    const r = rnd(23), near = (x, y) => ST.some((s) => (x > s.x - 1.6 && x < hallX(s) + 4.2 && y > s.y - 1.5));
    for (let i = 0, n = 0; i < 3000 && n < 80; i++) {
      const x = lerp(-24, 26, r()), y = lerp(-38, -1.8, r()), rr = 0.3 + r() * 0.35 * (1 + -y / 40);
      if (near(x, y)) continue;
      const role = y > -10.5 ? 'stone' : y > -25 ? 'granite' : 'basalt';
      add(blob(rr, n * 2.3 + 1, 0.28, 1.3, 1.4, 0.75, 0.45), role, x, y, 0.02, {cast: false, rot: [0, 0, r() * 3]}); n++;
    }
  }

  const dark = new THREE.MeshBasicMaterial({color: '#3d3430'});
  const flat = (w, h, color, x, y, z, ro = 4, parent = scene) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), color.isMaterial ? color : new THREE.MeshBasicMaterial({color})); m.position.set(x, y, z); m.renderOrder = ro; parent.add(m); return m; };

  // ── станции
  const stations = ST.map((s, i) => {
    const top = S(s.x, 0) + 0.01, hx = hallX(s), o = {};
    // ствол: эскалаторный наклон (или вертикальная шахта лифтов), рисуется вниз параметром p
    const len = s.lift ? top - (s.y + 1.4) : Math.hypot(ESC, top - (s.y + 1.2));
    const ang = s.lift ? 0 : Math.atan2(ESC, top - (s.y + 1.2));
    const sh = new THREE.Group(); sh.position.set(s.x, top, 0); sh.rotation.z = ang; scene.add(sh);
    const band = new THREE.PlaneGeometry(1, 1); band.translate(0, -0.5, 0);
    const tunnel = new THREE.Mesh(band, dark); tunnel.scale.x = s.lift ? 1.3 : 1.0; tunnel.position.z = 0.03; tunnel.renderOrder = 4; sh.add(tunnel);
    const steps = new THREE.Mesh(band, new THREE.MeshBasicMaterial({color: '#7a6a5c'})); steps.scale.x = 0.42; steps.position.z = 0.04; steps.renderOrder = 5; if (!s.lift) sh.add(steps);
    // светильники-балясины вдоль эскалатора
    const lampsE = [];
    if (!s.lift) for (let k = 0; k < 9; k++) { const m = box(0.09, 0.09, 0.04, 'lamp', 0.33, -(k + 0.5) * len / 9, 0.06, {parent: sh, r: 0.02, cast: false, mat: {emissive: 1, ei: 1.3}}); lampsE.push([m, (k + 0.5) / 9]); }
    // ступени-полоски едут вниз (медленно)
    const stepM = []; if (!s.lift) for (let k = 0; k < 12; k++) stepM.push(box(0.36, 0.05, 0.03, 'metal', 0, 0, 0.06, {parent: sh, r: 0.01, cast: false}));
    // кабина лифта
    const cab = s.lift ? box(0.95, 1.2, 0.2, 'metal', 0, 0, 0.07, {parent: sh, r: 0.06, cast: false}) : null;
    if (cab) box(0.5, 0.35, 0.03, 'lamp', 0, 0.2, 0.18, {parent: cab, r: 0.02, cast: false, mat: {emissive: 1, ei: 1.0}});
    // зал: тёплые стены, колонны, платформа, лампы; тоннели в обе стороны
    const hall = new THREE.Group(); scene.add(hall);
    const HW = 4.0, HH = 1.9, fy = s.y;
    const hallMat = new THREE.MeshBasicMaterial({color: '#e2d2b0'});
    flat(HW, HH, hallMat, hx, fy + HH / 2, 0.03, 4, hall);
    flat(6.0, 1.0, dark, hx, fy + 0.5, 0.025, 3, hall);
    for (let k = 0; k < 5; k++) box(0.22, HH - 0.25, 0.1, 'col', hx - HW / 2 + 0.4 + k * (HW - 0.8) / 4, fy + 0.25 + (HH - 0.25) / 2, 0.06, {parent: hall, r: 0.03, cast: false});
    box(HW, 0.2, 0.3, 'concrete', hx, fy + 0.1, 0.09, {parent: hall, cast: false});
    const hl = []; for (let k = 0; k < 3; k++) hl.push(box(0.6, 0.08, 0.06, 'lamp', hx - 1.2 + k * 1.2, fy + HH - 0.12, 0.08, {parent: hall, r: 0.02, cast: false, mat: {emissive: 1, ei: 1.2}}));
    // мостик от низа эскалатора к залу
    flat(s.lift ? 1.0 : 1.3, 1.3, dark, s.lift ? s.x + 0.5 : s.x + ESC + 0.1, fy + 0.65 + 0.6, 0.028, 4, hall);
    // поезд: кузов и полоса окон — коробки единичной ширины, обрезаются краями тоннеля
    const body = new THREE.Mesh(new THREE.BoxGeometry(1, 0.62, 0.3), new THREE.MeshLambertMaterial({color: i === 4 ? '#c8483a' : '#4d8fb0'}));
    const win = new THREE.Mesh(new THREE.BoxGeometry(1, 0.16, 0.02), new THREE.MeshBasicMaterial({color: '#ffe3a0'}));
    body.renderOrder = 6; win.renderOrder = 7; hall.add(body); hall.add(win);
    o.set = (p, open, t) => {
      p = Math.max(0, Math.min(1, p));
      const d = Math.max(0.001, len * p); tunnel.scale.y = d; steps.scale.y = d; tunnel.visible = steps.visible = p > 0.004;
      lampsE.forEach(([m, u]) => { m.visible = u < p - 0.02; });
      stepM.forEach((m, k) => { const u = ((k / 12) + t * 0.025) % 1; m.position.y = -u * len; m.visible = p > 0.99; });
      if (cab) { const yb = -len + 0.65, ph = (t * 0.12) % 2, f = ph < 1 ? sm(ph) : 1 - sm(ph - 1); cab.position.y = p < 0.99 ? -d + 0.65 : lerp(-0.65, yb, f); cab.visible = p > 0.03; }
      const g = sm((p - 0.82) / 0.18); hall.visible = g > 0.01; hall.scale.set(Math.max(0.001, g), 1, 1); hall.position.x = (1 - g) * (s.x + 1);
      // свет в зале: закрытая станция — темнее
      const lit = 0.35 + 0.65 * open; hallMat.color.setRGB(lerp(0.32, 0.886, lit), lerp(0.28, 0.824, lit), lerp(0.26, 0.69, lit)); hl.forEach((m) => { m.visible = open > 0.5; });
      // поезд: период 9 с; открытая станция — остановка у платформы, закрытая — мимо без остановки
      const L = 3.2, xs = hx - 3.0, xe = hx + 3.0, u = (t + i * 2.3) % 9;
      let c;
      if (open > 0.5) { const a = xs - L / 2, b = xe + L / 2; c = u < 3 ? lerp(a, hx, 1 - (1 - u / 3) ** 2) : u < 4.8 ? hx : u < 7.8 ? lerp(hx, b, ((u - 4.8) / 3) ** 2) : b; }
      else c = lerp(xs - L / 2, xe + L / 2, Math.min(1, u / 4.5));
      const l = Math.max(c - L / 2, xs), r = Math.min(c + L / 2, xe), w = r - l;
      const on = g > 0.999 && w > 0.02; body.visible = win.visible = on;
      if (on) { body.scale.x = w; body.position.set((l + r) / 2 - hall.position.x, fy + 0.52, 0.12); win.scale.x = Math.max(0.01, w - 0.3); win.position.set((l + r) / 2 - hall.position.x, fy + 0.62, 0.28); }
    };
    // павильон «М» наверху
    { const x = s.x, y = S(x, -1.5); box(2.2, 1.5, 1.5, 'wall', x, y + 0.75, -1.5, {r: 0.05}); box(2.4, 0.16, 1.7, 'roof', x, y + 1.58, -1.5, {r: 0.04});
      box(0.8, 1.0, 0.05, 'glassDark', x, y + 0.55, -0.72, {r: 0.02, cast: false});
      for (const [dx, a] of [[-0.26, 0], [0.26, 0], [-0.13, 0.5], [0.13, -0.5]]) { const m = box(0.09, 0.5, 0.05, 'red', x + dx, y + 2.05, -1.5, {r: 0.01, cast: false}); m.rotation.z = a; }
      box(0.06, 0.6, 0.06, 'metal', x, y + 1.95, -1.6, {r: 0.01, cast: false}); }
    return o;
  });

  // жёлтые рулетки глубины рядом со стволами
  const rulers = ST.map((s) => { const g = new THREE.BoxGeometry(0.14, 1, 0.04); g.translate(0, -0.5, 0); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: '#f2c230'})); m.position.set(s.x - 0.9, S(s.x - 0.9, 0), 0.05); m.renderOrder = 5; scene.add(m);
    const tip = box(0.5, 0.08, 0.04, 'jarA', s.x - 0.9, 0, 0.06, {cast: false, mat: {emissive: 1, ei: 0.4}}); return [m, tip, S(s.x - 0.9, 0) - s.y]; });

  // ── город: дома с полосами окон на заднем плане
  const winG = [];
  const bands = (w, d, x, z, y0, y1, step) => { for (let y = y0 + 0.8; y < y1 - 0.4; y += step) { const g1 = new THREE.BoxGeometry(w + 0.12, 0.32, d + 0.12); g1.translate(x, y, z); winG.push(g1); } };
  const tower = (x, z, w, d, h, role) => { const y0 = S(x, z) - 0.1; box(w, h, d, role, x, y0 + h / 2, z, {r: 0.05}); bands(w, d, x, z, y0, y0 + h, 1.0); box(w + 0.15, 0.25, d + 0.15, 'quayD', x, y0 + h + 0.12, z, {cast: false}); };
  { const r = rnd(57), roles = ['bA', 'bB', 'bC', 'bD', 'bE'];
    for (let i = 0; i < 26; i++) { const x = -26 + i * 2.2 + r() * 0.8, z = -6.5 - r() * 3 - (i % 3) * 3.5; if (Math.abs(x - TWX) < 3.5 && z > -11) continue; tower(x, z, 1.6 + r() * 1.2, 1.6 + r() * 1.2, 3 + r() * 7 + (x > 8 ? 5 : 0), roles[i % 5]); }
    for (let i = 0; i < 16; i++) { const x = -30 + i * 4 + r() * 1.5, z = -17 - r() * 6; tower(x, z, 2.4 + r() * 1.5, 2.4 + r() * 1.5, 6 + r() * 12 + (x > 6 ? 8 : 0), roles[(i + 2) % 5]); } }
  // небоскрёб 116 м: растёт параметром tw
  const twG = new THREE.Group(); twG.position.set(TWX, S(TWX, -1.6) - 0.05, -1.6); scene.add(twG);
  { const w = 2.6; box(w, TWH, w, 'bD', 0, TWH / 2, 0, {parent: twG, r: 0.06});
    const wg = []; for (let y = 0.9; y < TWH - 0.5; y += 0.92) { const g1 = new THREE.BoxGeometry(w + 0.12, 0.34, w + 0.12); g1.translate(0, y, 0); wg.push(g1); }
    add(mergeGeometries(wg), 'glassDark', 0, 0, 0, {parent: twG, cast: false}); box(w + 0.2, 0.3, w + 0.2, 'quayD', 0, TWH + 0.15, 0, {parent: twG, cast: false});
    box(0.1, 2.2, 0.1, 'metal', 0, TWH + 1.4, 0, {parent: twG, r: 0.02, cast: false}); }
  { const g = mergeGeometries(winG); add(g, 'glassDark', 0, 0, 0, {cast: false}); }
  // деревья вдоль улицы
  for (const x of [-19, -11.5, -4, 3.5, 11, 23, -26, 27]) tree(x, S(x, -4.3) - 0.05, -4.3, 1.5, 0.7, Math.round(x * 7 + 60));
  const clouds = [cloud(sky, -8, 16, -26, 1.8, 51), cloud(sky, 9, 22, -34, 2.1, 52), cloud(sky, 18, 13, -20, 1.2, 53), cloud(sky, -18, 20, -40, 2.4, 54), cloud(sky, 22, 34, -38, 2.0, 55)];

  // q: s1..s5 — ствол и зал (0..1); open3 — Адмиралтейская открыта (0 = поезда мимо); tw — небоскрёб; t — секунды
  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.18 + 0.05 * i); });
    const ps = [q.s5 ?? 0, q.s4 ?? 0, q.s3 ?? 0, q.s2 ?? 0, q.s1 ?? 0];
    stations.forEach((o, i) => o.set(ps[i], i === 2 ? (q.open3 ?? 1) : 1, t));
    rulers.forEach(([m, tip, D], i) => { const p = Math.max(0, Math.min(1, ps[i])); m.scale.y = Math.max(0.001, D * p); m.visible = tip.visible = p > 0.01; tip.position.y = m.position.y - D * p; });
    const tw = Math.max(0, Math.min(1, q.tw ?? 1)); twG.visible = tw > 0.005; twG.scale.set(1, Math.max(0.001, tw), 1);
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
