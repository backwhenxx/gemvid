// @ts-nocheck
// Мир «Топ-5 самых высоких ракет» (02.12): космодром у моря (1 ед. = 5 м), пять стартовых столов в ряд.
// New Glenn 98, SLS 98, Н-1 105, Сатурн-5 110,6, Starship 124. Места 5–2 лежат на транспортёрах и встают; №1 — ускоритель
// ловят «палочки» башни (хук), потом на него сверху опускается корабль.
import * as THREE from 'three';
import {makeKit, cutFace, ground, hills, rnd, sm, lerp, vnoise} from '../kit';

const K = 1 / 5, Z = -6;
export function S(x, z) { return 0.04 * Math.sin(x * 0.3 + z * 0.2) * sm((-z - 2) / 4) + 1.2 * sm((-z - 36) / 12); }
const B = [(x) => S(x, 0), (x) => S(x, 0) - 0.5, (x) => -1.7 - 0.1 * Math.sin(x * 0.7), (x) => -4.4 + 0.3 * Math.sin(x * 0.3), (x) => -11 + 0.4 * Math.sin(x * 0.2), () => -32];
const LAYERS = ['sand', 'gravel', 'clay', 'rock', 'deep'];
const PAD = 0.35; // верх бетонной площадки
const MT = PAD + 3.5; // верх стола Starship
export const ROCKETS = [
  {key: 'b5', x: -28, h: 98 * K, r: 0.7, rL: 0.7, o: 0.62},
  {key: 'b4', x: -14, h: 98 * K, r: 0.84, rL: 0.84, o: 1.0},
  {key: 'b3', x: 0, h: 105 * K, r: 1.25, rL: 1.7, o: 1.58},
  {key: 'b2', x: 14, h: 110.6 * K, r: 1.0, rL: 1.25, o: 0.92},
  {key: 'b1', x: 28, h: 124 * K, r: 0.9},
];
const BH = 71 * K; // ускоритель Super Heavy
const tip = (t, base = PAD + 0.6) => [t.x, base + t.h - 0.4, Z];
export const T = {b5: tip(ROCKETS[0]), b4: tip(ROCKETS[1]), b3: tip(ROCKETS[2]), b2: tip(ROCKETS[3]), b1: tip(ROCKETS[4], MT + 0.03),
  booster: [28, MT + 1.5 + 6, Z + 0.9], arms: [29.6, MT + 1.5 + BH - 1.4, Z + 1.2], tower: [31.3, 20, Z + 0.9],
  ship: [28, MT + BH + 5, Z + 0.9], engines: [0, PAD + 1.2, Z + 1.2], boosters: [-15.25, 6, Z + 0.4], moon: [20, 30, -95]};
const cam = (x, y, d) => ({pos: [x + 5, y + 1.5, d], look: [x, y, Z], fov: 40});
export const CAMS = {
  hook: {pos: [36, 17, 24], look: [28.5, 16.5, Z], fov: 40},
  hook2: {pos: [20, 24, 72], look: [18, 12, Z], fov: 40},
  b5: cam(-28, 10, 34), b4: cam(-14, 10, 35), b3: cam(0, 11, 37), b2: cam(14, 11.5, 39), b1: cam(28, 14, 44),
  wide: {pos: [10, 16, 74], look: [8, 13, Z], fov: 40},
  cover: {pos: [8, 13, 60], look: [6, 13, Z], fov: 40},
};

export function build(scene, sky) {
  const Kc = makeKit(scene, {grass: '#a9b86a', sand: '#d8c79a', concrete: '#cfc8bc', padC: '#bdb6aa', scorch: '#5a5550', asphalt: '#6f7177',
    rw: '#eeebe4', rk: '#2f3136', ro: '#d9792f', steel: '#b9bec6', steelD: '#8d939c', tile: '#33353b', twr: '#5b6068', lut: '#b5543c',
    trailer: '#d9a53a', tank: '#e9e6df', vab: '#d7d3cb', door: '#9aa3ad', cloudDark: '#7d8290', smoke: '#e6e2da', bldA: '#d8c7ad', bldB: '#c4ccd4'});
  const {add, box, cyl, blob, tree, cloud, smoke} = Kc;
  cutFace(Kc, LAYERS, (k, x) => B[k](x), -60, 60, []);
  ground(Kc, S, 'grass', -60, 60, -46, 1.2);
  hills(Kc, 'hillMid', -45.5, -80, (x, z) => S(x, -46) - 0.3 + 5 * sm((-z - 46) / 30) * (0.55 + 0.45 * Math.sin(x * 0.06 + 0.8)) + vnoise(x * 0.12, 0, z * 0.12), 3);
  hills(Kc, 'hillFar', -76, -170, (x, z) => 3 + 14 * sm((-z - 76) / 60) * (0.55 + 0.45 * Math.sin(x * 0.04 + 2.5)) + 2 * vnoise(x * 0.06, 3, z * 0.06), 6);
  // дорога вдоль фронта (грузовики), подъездные дороги к столам
  box(120, 0.12, 3.2, 'asphalt', 0, 0.08, -1.8, {r: 0.02, cast: false}); for (let x = -58; x < 58; x += 2.4) box(1.1, 0.03, 0.14, 'white', x, 0.155, -1.8, {cast: false});
  const cars = []; for (let i = 0; i < 6; i++) { const c = new THREE.Group(); scene.add(c); box(1.3, 0.5, 0.6, ['white', 'trailer', 'blue'][i % 3], 0, 0.4, 0, {parent: c, r: 0.08}); box(0.45, 0.42, 0.56, 'glassDark', 0.75, 0.45, 0, {parent: c, r: 0.06}); cars.push(c); }
  // площадки, гравийные пути назад (по ним привезли ракеты)
  for (const t of ROCKETS) {
    box(8, 0.6, 8, 'padC', t.x, PAD - 0.3, Z, {r: 0.05});
    box(3.2, 0.2, 22, 'sand', t.x, 0.06, Z - 15, {r: 0.02, cast: false});
    box(2.4, 0.05, 2.4, 'scorch', t.x, PAD + 0.03, Z + 2.5, {r: 0.02, cast: false}); // газоотвод
  }
  // фон: корпус вертикальной сборки, баки-шары, водонапорная башня, ангары, деревья
  box(9, 13, 8, 'vab', -6, S(-6, -38) + 6.5, -38, {r: 0.1}); box(2.4, 11, 0.2, 'door', -6, S(-6, -38) + 5.5, -33.9, {r: 0.03});
  for (const [x, z] of [[-21, -24], [7, -24], [36, -26], [-40, -22]]) { const y0 = S(x, z); add(new THREE.SphereGeometry(1.5, 16, 10), 'tank', x, y0 + 2.1, z); for (let i = 0; i < 4; i++) cyl(0.12, 0.12, 1.6, 'steelD', x + Math.cos(i * 1.57) * 1, y0 + 0.8, z + Math.sin(i * 1.57) * 1, {seg: 6}); }
  { const x = 20, z = -30, y0 = S(x, z); cyl(0.35, 0.35, 7, 'steelD', x, y0 + 3.5, z, {seg: 8}); add(new THREE.SphereGeometry(1.4, 16, 10), 'tank', x, y0 + 7.6, z); }
  for (const [x, z, w] of [[-34, -34, 6], [26, -40, 7], [44, -34, 5], [-50, -30, 6]]) { const y0 = S(x, z); box(w, 3, 4, ['bldA', 'bldB'][Math.abs(x) % 2], x, y0 + 1.5, z, {r: 0.05}); box(w + 0.2, 0.2, 4.2, 'stone', x, y0 + 3.05, z, {r: 0.03}); }
  { const r = rnd(31); for (let i = 0, n = 0; i < 400 && n < 46; i++) { const x = lerp(-58, 58, r()), z = lerp(-44, -0.6, r());
    if (ROCKETS.some((t) => Math.abs(t.x - x) < 6)) continue; if (Math.abs(x + 6) < 7 && z < -32) continue; if (z > -3.6 && z < -0.6 && Math.abs(z + 1.8) < 1.9) continue;
    tree(x, S(x, z) - 0.03, z, 0.55 + r() * 0.3, 0.45 + r() * 0.2, n + 300); n++; } }

  // ── ракеты 5–2: группа с осью у основания; лёжа — вдоль −z на транспортёре, потом встаёт
  const pivots = {};
  const mkR = (t) => { const p = new THREE.Group(); p.position.set(t.x, PAD + 0.6, Z); scene.add(p); const g = new THREE.Group(); p.add(g); pivots[t.key] = p; return g; };
  const L = (pts, role, y, g, seg = 16) => add(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg), role, 0, y, 0, {parent: g});
  const nose = (r, h, n = 6) => Array.from({length: n + 1}, (_, i) => [r * Math.sqrt(Math.max(0, 1 - (i / n) ** 2)) + (i === n ? 0.001 : 0), h * i / n]);
  const C = (r0, r1, h, role, y, g, seg = 16) => add(new THREE.CylinderGeometry(r1, r0, h, seg), role, 0, y + h / 2, 0, {parent: g});
  for (const t of ROCKETS.slice(0, 4)) { // постамент-стол и транспортёр
    const o = t.o, w = 0.5; for (const s of [-1, 1]) { box(w, 0.6, 2 * (o + w), 'concrete', t.x + s * (o + w / 2), PAD + 0.3, Z, {r: 0.04}); box(2 * o, 0.6, w, 'concrete', t.x, PAD + 0.3, Z + s * (o + w / 2), {r: 0.04}); }
    box(2.6, 0.8, 15, 'trailer', t.x, 0.58, Z - 11, {r: 0.06}); for (let k = 0; k < 6; k++) for (const s of [-1, 1]) cyl(0.28, 0.28, 0.25, 'rk', t.x + s * 1.35, 0.3, Z - 5.5 - k * 2.2, {seg: 10, rot: [0, 0, Math.PI / 2]});
  }
  { // 5. New Glenn: белый, ступень с чёрной полосой, обтекатель 7 м
    const t = ROCKETS[0], g = mkR(t), H = t.h, r = t.r;
    C(r, r, 11.4, 'rw', 0, g); C(r * 1.01, r * 1.01, 0.5, 'rk', 10.4, g); C(r, r, 3.6, 'rw', 11.4, g); C(r * 1.01, r * 1.01, 0.25, 'rk', 14.4, g);
    L(nose(r, H - 15), 'rw', 15, g); C(r * 0.55, r * 0.8, 0.6, 'rk', -0.55, g, 12);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; box(0.12, 2.2, 0.5, 'rk', Math.cos(a) * (r + 0.1), 1.2, Math.sin(a) * (r + 0.1), {parent: g, rot: [0, -a, 0]}); }
  }
  { // 4. SLS: оранжевый центральный блок, два белых ускорителя, верхняя ступень, «Орион» и мачта САС
    const t = ROCKETS[1], g = mkR(t), r = t.r;
    C(r, r, 13, 'ro', 0, g); C(r * 0.5, r * 0.7, 0.6, 'rk', -0.55, g, 12);
    for (const s of [-1, 1]) { const b = new THREE.Group(); b.position.x = s * (r + 0.4); g.add(b); C(0.37, 0.37, 9.8, 'rw', 0, b, 12); L(nose(0.37, 1.0, 4), 'rw', 9.8, b, 12); C(0.28, 0.4, 0.5, 'rk', -0.45, b, 10); for (const y of [2.5, 5, 7.5]) C(0.385, 0.385, 0.16, 'steelD', y, b, 12); }
    C(r, 0.55, 1.2, 'rw', 13, g); C(0.55, 0.55, 1.6, 'rw', 14.2, g); C(0.55, 0.62, 0.6, 'steelD', 15.8, g); C(0.62, 0.2, 1.4, 'rw', 16.4, g); C(0.06, 0.06, 1.8, 'rw', 17.8, g, 6);
  }
  const n1fl = [];
  { // 3. Н-1: конус из трёх ступеней, 30 сопел по краю днища, решётчатые проставки
    const t = ROCKETS[2], g = mkR(t), H = t.h;
    C(1.7, 1.3, 6.1, 'rw', 0, g); C(1.31, 1.31, 0.35, 'rk', 6.1, g); C(1.3, 0.95, 4.0, 'rw', 6.45, g); C(0.96, 0.96, 0.3, 'rk', 10.45, g);
    C(0.95, 0.75, 3.0, 'rw', 10.75, g); C(0.75, 0.75, 0.3, 'steelD', 13.75, g); C(0.75, 0.6, 2.3, 'rw', 14.05, g); C(0.6, 0.45, 2.0, 'steelD', 16.35, g);
    L(nose(0.45, 1.2, 4), 'rw', 18.35, g, 12); C(0.05, 0.05, H - 19.55, 'rw', 19.55, g, 6);
    for (let i = 0; i < 30; i++) { const ring = i < 24, a = ring ? i / 24 * Math.PI * 2 : (i - 24) / 6 * Math.PI * 2, rr = ring ? 1.35 : 0.55;
      add(new THREE.CylinderGeometry(0.11, 0.17, 0.35, 8), 'rk', Math.cos(a) * rr, -0.18, Math.sin(a) * rr, {parent: g}); }
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; const f = box(0.08, 1.6, 0.9, 'steelD', Math.cos(a) * 1.65, 0.8, Math.sin(a) * 1.65, {parent: g}); f.rotation.y = -a; }
    { const fl = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.6, 16, 1, true), new THREE.MeshBasicMaterial({color: '#ffc46b', transparent: true, opacity: 0.85, side: THREE.DoubleSide})); fl.rotation.x = Math.PI; fl.position.y = -1.6; fl.renderOrder = 7; g.add(fl); n1fl.push(fl); }
  }
  { // 2. Сатурн-5: белая первая ступень с чёрными шашками, стабилизаторы, вторая, третья, «Аполлон» и мачта САС
    const t = ROCKETS[3], g = mkR(t), r = t.r;
    C(r, r, 8.4, 'rw', 0, g); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; add(new THREE.CylinderGeometry(r * 1.012, r * 1.012, 2.6, 8, 1, true, a, Math.PI / 4), 'rk', 0, 4.5 + (k % 2) * 2.6, 0, {parent: g}); }
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; const f = box(0.1, 1.3, 0.8, 'rk', Math.cos(a) * (r + 0.35), 0.65, Math.sin(a) * (r + 0.35), {parent: g}); f.rotation.y = -a; }
    C(r * 0.6, r * 0.85, 0.6, 'rk', -0.55, g, 12);
    C(r * 1.005, r * 1.005, 0.3, 'rk', 8.4, g); C(r, r, 4.9, 'rw', 8.7, g); C(r * 1.005, r * 1.005, 0.3, 'rk', 13.6, g);
    C(r, 0.66, 1.0, 'rw', 13.9, g); C(0.66, 0.66, 3.4, 'rw', 14.9, g); C(0.66, 0.66, 0.25, 'rk', 18.3, g); C(0.66, 0.66, 1.0, 'steelD', 18.55, g);
    C(0.66, 0.08, 1.2, 'rw', 19.55, g); C(0.05, 0.05, 1.4, 'lut', 20.75, g, 6);
    box(2, 21, 2, 'lut', 14 + 3.4, PAD + 10.5, Z, {r: 0.04}); for (let k = 1; k < 7; k++) box(2.1, 0.12, 2.1, 'rk', 14 + 3.4, PAD + k * 3, Z, {cast: false});
    box(1.6, 0.25, 0.35, 'lut', 14 + 1.9, PAD + 18, Z, {r: 0.03}); box(1.1, 0.2, 0.2, 'lut', 14 + 3.4, PAD + 21.5, Z, {r: 0.02});
  }
  // ── 1. Starship: стол на ногах, башня с «палочками», ускоритель и корабль
  const SX = 28, TX = SX + 3.3;
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; cyl(0.32, 0.32, MT - PAD - 0.5, 'concrete', SX + Math.cos(a) * 1.9, PAD + (MT - PAD - 0.5) / 2, Z + Math.sin(a) * 1.9, {seg: 8}); }
  add(new THREE.CylinderGeometry(2.4, 2.4, 0.5, 20), 'steelD', SX, MT - 0.25, Z);
  box(1.8, 29, 1.8, 'twr', TX, PAD + 14.5, Z, {r: 0.04}); for (let k = 1; k < 10; k++) box(1.9, 0.14, 1.9, 'steelD', TX, PAD + k * 3, Z, {cast: false});
  box(2.6, 0.5, 2.6, 'twr', TX, PAD + 29.2, Z, {r: 0.04}); cyl(0.06, 0.06, 2, 'twr', TX, PAD + 30.4, Z, {seg: 6});
  const carr = new THREE.Group(); scene.add(carr); box(0.5, 1.2, 2.2, 'steelD', TX - 1.15, 0, Z, {parent: carr, r: 0.04});
  const arms = [];
  for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(TX - 1.3, 0, Z + s * 1.2); carr.add(a); box(5, 0.36, 0.26, 'steel', -2.5, 0, 0, {parent: a, r: 0.04}); box(0.5, 0.5, 0.36, 'steelD', -0.2, 0, 0, {parent: a, r: 0.04}); a.userData.s = s; arms.push(a); }
  const boost = new THREE.Group(); scene.add(boost);
  { const r = 0.9; C(r, r, BH, 'steel', 0, boost, 18); C(r * 1.006, r * 1.006, 0.35, 'rk', BH - 1.2, boost, 18); C(r * 0.7, r * 0.9, 0.45, 'rk', -0.43, boost, 14);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; const f = box(0.12, 0.9, 0.9, 'steelD', Math.cos(a) * (r + 0.4), BH - 0.6, Math.sin(a) * (r + 0.4), {parent: boost}); f.rotation.y = -a; }
    for (const s of [-1, 1]) box(0.3, 0.22, 0.4, 'rk', 0, BH - 1.4 + 0.31, s * 1.1, {parent: boost, r: 0.03}); // упоры, на которые ложатся «палочки»
    C(r, r, 0.9, 'steelD', BH, boost, 18); }
  const fl = new THREE.Group(); boost.add(fl);
  { const o = new THREE.Mesh(new THREE.ConeGeometry(0.85, 4.2, 16, 1, true), new THREE.MeshBasicMaterial({color: '#ffb347', transparent: true, opacity: 0.8, side: THREE.DoubleSide})); o.rotation.x = Math.PI; o.position.y = -2.6; o.renderOrder = 7; fl.add(o);
    const i2 = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.4, 12, 1, true), new THREE.MeshBasicMaterial({color: '#fff0c4', transparent: true, opacity: 0.9, side: THREE.DoubleSide})); i2.rotation.x = Math.PI; i2.position.y = -1.7; i2.renderOrder = 8; fl.add(i2); }
  const ship = new THREE.Group(); scene.add(ship); const SH = 124 * K - BH - 0.9;
  { const r = 0.9; add(new THREE.CylinderGeometry(r, r, SH - 3, 18, 1, false, 0, Math.PI), 'steel', 0, (SH - 3) / 2, 0, {parent: ship}); add(new THREE.CylinderGeometry(r, r, SH - 3, 18, 1, false, Math.PI, Math.PI), 'tile', 0, (SH - 3) / 2, 0, {parent: ship});
    L(nose(r, 3, 6), 'steel', SH - 3, ship, 18);
    for (const s of [-1, 1]) { box(0.12, 2.2, 0.9, 'tile', s * (r + 0.2), 1.3, 0, {parent: ship}); box(0.1, 1.2, 0.6, 'tile', s * (r * 0.6 + 0.15), SH - 2.0, 0, {parent: ship}); } }
  const smk = smoke(SX, MT + 0.2, Z + 0.8, 7, 1.5);
  // жёлтые ленты высоты
  const tapes = {};
  for (const t of ROCKETS) {
    const base = t.key === 'b1' ? MT + 0.03 : PAD + 0.6, xo = t.key === 'b1' ? -3.6 : t.key === 'b2' ? -3.4 : 3.4;
    const g = new THREE.PlaneGeometry(0.22, 1); g.translate(0, -0.5, 0);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: '#ffd23a'})); const yt = base + t.h;
    m.position.set(t.x + xo, yt, Z + 3.2); m.renderOrder = 6; scene.add(m);
    const cap = box(0.55, 0.12, 0.1, 'dark', m.position.x, yt + 0.06, Z + 3.2, {r: 0.02, cast: false});
    const lead = box(Math.abs(xo) - 0.4, 0.06, 0.06, 'dark', t.x + xo / 2 + Math.sign(-xo) * 0.2, yt, Z + 3.2, {cast: false});
    tapes[t.key] = (p) => { m.scale.y = Math.max(0.001, t.h * p); m.visible = cap.visible = lead.visible = p > 0.005; };
  }
  // «вровень»: линия от вершины New Glenn к вершине SLS
  const eq = box(1, 0.1, 0.1, 'dark', 0, PAD + 0.6 + 98 * K, Z + 3.2, {cast: false}); eq.geometry.translate(0.5, 0, 0);
  const moon = add(new THREE.SphereGeometry(4.5, 16, 12), 'x', 20, 0, -95, {parent: sky, cast: false, recv: false, material: new THREE.MeshBasicMaterial({color: '#f3ecd9', fog: false})});
  const clouds = [cloud(sky, -20, 34, -55, 3.0, 51), cloud(sky, 12, 38, -62, 3.5, 52), cloud(sky, 40, 31, -50, 2.2, 53), cloud(sky, -42, 40, -70, 4.0, 54)];

  // q: b5..b2 — 0..0.5 встаёт, 0.5..1 лента; sb — посадка ускорителя (хук, 0..1); st — 0..0.3 опустили на стол, 0.3..0.7 корабль, 0.7..1 лента;
  // eq — линия «вровень»; fire — пламя Н-1; moon — восход Луны
  const animate = (q) => {
    const t = q.t;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    for (const rk of ROCKETS.slice(0, 4)) { const p = q[rk.key] ?? 0, e = sm(p / 0.5), th = (1 - e) * Math.PI / 2, pv = pivots[rk.key];
      pv.rotation.x = -th; pv.position.y = PAD + 0.6 + (rk.rL + 0.03) * Math.sin(th); tapes[rk.key](sm((p - 0.5) / 0.5)); }
    // ускоритель: 0..0.55 спуск с торможением, 0.3..0.5 руки сходятся
    const sb = q.sb ?? 1, st = q.st ?? 0, hang = MT + 0.03 + 1.5;
    const d = 1 - Math.min(1, sb / 0.55), by = hang + 10 * d * d * (1 + 0.4 * d) - 1.5 * sm(st / 0.3);
    boost.position.set(SX, by, Z);
    const burn = sb < 0.55 ? 1 : 1 - sm((sb - 0.55) / 0.06); fl.visible = burn > 0.02; fl.scale.set(1, burn * (1 + 0.03 * Math.sin(t * 12)), 1);
    smk(t, burn * sm(sb / 0.2) * 0.9);
    const close = sm((sb - 0.28) / 0.22) * (1 - sm((st - 0.3) / 0.12));
    arms.forEach((a) => (a.rotation.y = a.userData.s * (1 - close) * 0.6));
    carr.position.y = by + BH - 1.4;
    const sp = sm((st - 0.3) / 0.4); ship.visible = st > 0.3; ship.position.set(SX, MT + 0.03 + BH + 0.9 + 0.02 + 16 * (1 - sp) * (1 - sp), Z);
    tapes.b1(sm((st - 0.7) / 0.3));
    const ev = sm(q.eq ?? 0); eq.visible = ev > 0.01; eq.position.x = -28 + 3.4; eq.scale.x = Math.max(0.01, 10.6 * ev);
    const fv = q.fire ?? 0; n1fl[0].visible = fv > 0.01; n1fl[0].scale.set(1, fv * (1 + 0.04 * Math.sin(t * 11)), 1);
    const mv = sm(q.moon ?? 0); moon.position.y = lerp(4, 30, mv); moon.visible = mv > 0.01;
    cars.forEach((c, i) => { const dir = i % 2 ? -1 : 1, u = ((t * 0.03 + i * 0.17) % 1 + 1) % 1; c.position.set(dir * lerp(-58, 58, u), 0.08, 4 + dir * 0.75); c.rotation.y = dir > 0 ? 0 : Math.PI; });
  };
  animate({t: 0});
  return {animate, T, wins: Kc.wins, lamps: Kc.lamps};
}
