// @ts-nocheck
// Мир «Топ-5 самых больших пирамид по объёму» (30.11, копия truby): пустыня в ряд (1 ед. = 20 м).
// Ломаная 1,24 млн м³ · Красная 1,69 · Хефрен 2,2 (на скале, облицовка у вершины) · Хеопс 2,6 (+ пирамиды цариц) ·
// Чолула 4,45 млн м³ — заросший холм с церковью; передняя половина уходит в землю → в срезе шесть пирамид одна в другой и тоннели.
import * as THREE from 'three';
import {makeKit, cutFace, ground, hills, rnd, sm, lerp, hash3, vnoise} from '../kit';

const Z = -10, XC = -30, ZC = -15.5, RT = 3, RM = 11.6, HM = 3.3, R2 = Math.SQRT2;
export function S(x, z) { return 0.05 * Math.sin(x * 0.3 + z * 0.2) * sm((-z - 2) / 4) + 1.5 * sm((-z - 30) / 12); }
const B = [(x) => S(x, 0), (x) => S(x, 0) - 0.5, (x) => -1.8 - 0.1 * Math.sin(x * 0.7), (x) => -4.6 + 0.3 * Math.sin(x * 0.3), (x) => -11 + 0.4 * Math.sin(x * 0.2), () => -32];
const LAYERS = ['sand', 'sandDeep', 'clay', 'rock', 'deep'];
// высота холма Чолулы по радиусу: плоская макушка (церковь), выпуклые склоны
const hM = (r) => r <= RT ? HM : r >= RM ? 0 : HM * (1 - Math.pow((r - RT) / (RM - RT), 2.5));
// [ключ, x, половина основания, высота, профиль (полуширина, высота) снизу вверх, цвет]
export const PYR = [
  {key: 'b5', x: -8, half: 4.725, h: 5.24, prof: [[4.725, 0], [2.945, 2.45], [0, 5.24]], role: 'bent'},
  {key: 'b4', x: 8, half: 5.5, h: 5.2, prof: [[5.5, 0], [0, 5.2]], role: 'redP'},
  {key: 'b3', x: 24, half: 5.375, h: 7.18, prof: [[5.375, 0], [0, 7.18]], role: 'khafre', base: 0.5},
  {key: 'b2', x: 40, half: 5.75, h: 7.33, prof: [[5.75, 0], [0, 7.33]], role: 'khufu'},
];
const y0c = () => S(XC, ZC);
const apex = (p) => [p.x, S(p.x, Z) + (p.base || 0) + p.h - 0.25, Z + 0.3];
export const T = {
  b5: apex(PYR[0]), b4: apex(PYR[1]), b3: apex(PYR[2]), b2: apex(PYR[3]),
  bend: [-8 + 2.2, S(-8, Z) + 2.45, Z + 3.0], b5f: [-8, 1.0, Z + 4.6], b4f: [8, 1.2, Z + 5.2], cap: [24, S(24, Z) + 0.5 + 6.3, Z + 0.6], rockB: [24 + 5.6, 0.35, Z + 6.2],
  b3f: [24, 1.6, Z + 5], b2f: [40, 1.4, Z + 5.4], queens: [48.6, 0.8, Z + 2.5],
  hill: [XC + 6, 2.2, ZC + 6], church: [XC + 0.3, 3.3 + 1.0, ZC - 1.6], width: [XC + 6, 0.45, ZC + RM + 0.6], khW: [XC - 3, 0.75, ZC + RM + 0.6], c1: [XC + 5, 2.0, ZC + RM + 0.25],
  lay0: [XC, 0.8, ZC + 0.5], lay5: [XC + 7.6, 0.5, ZC + 0.3], tun: [XC - 4, 0.4, ZC + 0.6], popo: [-78, 20, -150],
};
export const CAMS = {
  hook: {pos: [XC + 14, 10, ZC + 30], look: [XC, 2.2, ZC], fov: 40},
  hook2: {pos: [XC + 10, 8.5, ZC + 27], look: [XC + 0.5, 2.4, ZC], fov: 40},
  b5: {pos: [-8 + 4, 6.5, Z + 32], look: [-8, 2.8, Z], fov: 40},
  b4: {pos: [8 + 4, 6.5, Z + 32], look: [8, 2.7, Z], fov: 40},
  b3: {pos: [24 + 4, 7.2, Z + 33], look: [24, 3.8, Z], fov: 40},
  b2: {pos: [40 + 4.5, 7.2, Z + 34], look: [40, 3.8, Z], fov: 40},
  wide: {pos: [62, 13, 26], look: [12, 3, -12], fov: 40},
  chol: {pos: [XC + 14, 12, ZC + 40], look: [XC, 1.6, ZC], fov: 46},
  sec: {pos: [XC + 1.2, 3.0, ZC + 26], look: [XC, 1.6, ZC], fov: 56},
  end: {pos: [XC + 7, 8, ZC + 38], look: [XC, 2.0, ZC], fov: 48},
  cover: {pos: [XC + 12, 9.5, ZC + 30], look: [XC, 2.4, ZC], fov: 40},
};

export function build(scene, sky) {
  const Kc = makeKit(scene, {sand: '#ecd29a', sandDeep: '#d9b97c', clay: '#c98a5c', rock: '#a08f86', deep: '#7d7280', hillMid: '#e2c48c', hillFar: '#c9c3c9',
    bent: '#d8b886', redP: '#cf8f68', khafre: '#d9b47a', casing: '#f1e6c8', khufu: '#d6b27a', rockP: '#b9a17c', mound: '#8db35e', moundD: '#7aa352',
    earth: '#9a6f4c', L0: '#e8d6a8', L1: '#c97f5a', L2: '#dcc28c', L3: '#b86a4a', L4: '#e2b878', L5: '#a8805e', tunnel: '#2e2a2a',
    churchY: '#eebc4a', tile: '#c8643c', popo: '#8f8a94', snow: '#f4f6fa', bus: '#f2efe6', hA: '#e8b04a', hB: '#d9714f', hC: '#6fa8c9', hD: '#efe2c6', hE: '#88b87a', tapeK: '#f4f1ea'});
  const {add, box, cyl, blob, tree, cloud, smoke} = Kc;
  cutFace(Kc, LAYERS, (k, x) => B[k](x), -60, 60, []);
  ground(Kc, S, 'sand', -60, 60, -40, 1.2);
  hills(Kc, 'hillMid', -39.5, -80, (x, z) => S(x, -40) - 0.3 + 5 * sm((-z - 40) / 30) * (0.55 + 0.45 * Math.sin(x * 0.07 + 0.8)) + vnoise(x * 0.12, 0, z * 0.12), 3);
  hills(Kc, 'hillFar', -76, -170, (x, z) => 3 + 12 * sm((-z - 76) / 60) * (0.55 + 0.45 * Math.sin(x * 0.04 + 2.5)) + 2 * vnoise(x * 0.06, 3, z * 0.06), 6);
  // Попокатепетль за Чолулой: конус со снежной шапкой и дымком
  { const H = 22, R = 30, x = -78, z = -150, y = 1;
    add(new THREE.ConeGeometry(R, H, 14, 1), 'popo', x, y + H / 2, z, {cast: false, recv: false});
    const f = 0.27; add(new THREE.ConeGeometry(R * f * 1.04, H * f * 1.04, 14, 1), 'snow', x, y + H - H * f * 1.04 / 2 + 0.25, z, {cast: false, recv: false}); }
  const popoSmoke = smoke(-78, 23.5, -150, 8, 3.5);
  { const r = rnd(3); for (let i = 0; i < 22; i++) { const x = lerp(-56, 56, r()), y = lerp(-9, -1.8, r()), rr = 0.2 + r() * 0.35; add(blob(rr, i, 0.25, 1.3, 1.3, 0.8, 0.5), 'stone', x, y, 0.02, {cast: false, rot: [0, 0, r() * 3]}); } }
  // камни и барханы в пустыне
  { const r = rnd(7); for (let i = 0, n = 0; i < 200 && n < 26; i++) { const x = lerp(-14, 58, r()), z = lerp(-36, -3.5, r());
      if (PYR.some((p) => Math.abs(p.x - x) < p.half + 1.5 && Math.abs(Z - z) < p.half + 1.5)) continue; if (Math.abs(z + 1.8) < 2) continue;
      const big = r() < 0.4; add(blob(big ? 1.4 + r() : 0.25 + r() * 0.3, i + 40, 0.25, 1.2, 1.6, big ? 0.35 : 0.7, 1.2), big ? 'sandDeep' : 'stone', x, S(x, z) - (big ? 0.15 : 0.05), z, {cast: !big}); n++; } }
  // дорога вдоль ряда
  box(120, 0.12, 3.2, 'asphalt', 0, 0.08, -1.8, {r: 0.02, cast: false}); for (let x = -58; x < 58; x += 2.4) box(1.1, 0.03, 0.14, 'white', x, 0.155, -1.8, {cast: false});
  const cars = []; for (let i = 0; i < 10; i++) { const c = new THREE.Group(); scene.add(c); const bus = i % 3 === 0;
    box(bus ? 1.8 : 0.9, bus ? 0.6 : 0.38, 0.55, bus ? 'bus' : ['red', 'white', 'carBody', 'dark'][i % 4], 0, bus ? 0.44 : 0.33, 0, {parent: c, r: 0.08});
    box(bus ? 1.6 : 0.5, bus ? 0.2 : 0.26, 0.57, 'glassDark', bus ? 0 : -0.05, bus ? 0.58 : 0.6, 0, {parent: c, r: 0.04}); cars.push(c); }
  // туристические автобусы у Хеопса
  for (let i = 0; i < 3; i++) { const x = 32 + i * 2.3, z = -4.3; box(1.8, 0.6, 0.55, 'bus', x, S(x, z) + 0.36, z, {r: 0.08}); box(1.6, 0.2, 0.57, 'glassDark', x, S(x, z) + 0.5, z, {r: 0.04, cast: false}); }

  // ── египетские пирамиды: Lathe с 4 гранями, растут scale.y, сверху лента-рулетка
  const groups = {};
  const lathe = (prof, role, g, y0 = 0) => { const pts = [new THREE.Vector2(prof[0][0] * R2 + 0.14, -0.12)].concat(prof.map(([w, h]) => new THREE.Vector2(w * R2, h - y0)));
    const geo = new THREE.LatheGeometry(pts, 4, Math.PI / 4); return add(geo, role, 0, y0, 0, {parent: g, mat: {side: THREE.DoubleSide}}); };
  for (const p of PYR) {
    const g = new THREE.Group(); const yb = S(p.x, Z) + (p.base || 0); g.position.set(p.x, yb, Z); scene.add(g); groups[p.key] = g;
    if (p.key === 'b3') { // Хефрен: тело до 0.8H, сверху уцелевшая светлая облицовка
      const hc = p.h * 0.8, wc = p.half * 0.2;
      lathe([[p.half, 0], [wc, hc]], p.role, g);
      const top = new THREE.LatheGeometry([new THREE.Vector2(wc * R2, 0), new THREE.Vector2(0, p.h - hc)], 4, Math.PI / 4); add(top, 'casing', 0, hc, 0, {parent: g});
      box(14, 0.7, 14, 'rockP', p.x, S(p.x, Z) + 0.15, Z, {r: 0.15});
    } else lathe(p.prof, p.role, g);
  }
  // пирамиды цариц у Хеопса — растут вместе с ним
  const queens = new THREE.Group(); scene.add(queens);
  for (let i = 0; i < 3; i++) { const x = 48.6, z = Z + 3.4 - i * 3.2, qg = new THREE.Group(); qg.position.set(x, S(x, z), z); queens.add(qg); lathe([[1.15, 0], [0, 1.45]], 'khufu', qg); }
  // ленты-рулетки: слева спереди от пирамиды, от вершины до земли
  const tapes = {};
  const mkTape = (key, x, z, ytop, xa) => {
    const g = new THREE.PlaneGeometry(0.22, 1); g.translate(0, -0.5, 0);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: '#ffd23a'})); m.position.set(x, ytop, z); m.renderOrder = 6; scene.add(m);
    const cap = box(0.55, 0.12, 0.1, 'dark', x, ytop + 0.06, z, {r: 0.02, cast: false});
    const lead = box(Math.abs(x - xa) - 0.3, 0.06, 0.06, 'dark', (x + xa) / 2 + (xa > x ? 0.15 : -0.15), ytop, z, {cast: false});
    const yb = ytop - S(x, z) - 0.02; tapes[key] = (p) => { m.scale.y = Math.max(0.001, yb * p); m.visible = cap.visible = lead.visible = p > 0.005; };
  };
  for (const p of PYR) mkTape(p.key, p.x - p.half * 0.62, Z + p.half + 0.9, S(p.x, Z) + (p.base || 0) + p.h, p.x);
  mkTape('c1', XC + 5, ZC + RM + 0.25, y0c() + HM, XC + RT);

  // ── Чолула: холм из двух половин (передняя уходит в землю), церковь, деревья; в срезе — шесть пирамид и тоннели
  const yc = y0c();
  const prof = []; prof.push(new THREE.Vector2(RM + 0.3, -0.35)); for (let i = 0; i <= 14; i++) { const r = lerp(RM, RT, i / 14); prof.push(new THREE.Vector2(r, hM(r))); } prof.push(new THREE.Vector2(0, HM));
  const frontG = new THREE.Group(); frontG.position.set(XC, yc, ZC); scene.add(frontG);
  add(new THREE.LatheGeometry(prof, 20, Math.PI / 2, Math.PI), 'mound', XC, yc, ZC, {mat: {side: THREE.DoubleSide}});
  add(new THREE.LatheGeometry(prof, 20, -Math.PI / 2, Math.PI), 'mound', 0, 0, 0, {parent: frontG, mat: {side: THREE.DoubleSide}});
  // Lathe: точка (sinφ·r, y, cosφ·r) → φ∈[π/2, 3π/2] — задняя половина (z<0)
  const shapeProf = (half, fn) => { const s = new THREE.Shape(); s.moveTo(-half, -0.3); for (let i = 0; i <= 40; i++) { const x = lerp(-half, half, i / 40); s.lineTo(x, fn(Math.abs(x))); } s.lineTo(half, -0.3); s.closePath(); return s; };
  const sec = new THREE.Group(); sec.position.set(XC, yc, ZC); scene.add(sec); sec.visible = false;
  add(new THREE.ShapeGeometry(shapeProf(RM + 0.25, (r) => Math.max(-0.3, hM(r) - 0.06)), 60), 'earth', 0, 0, 0.03, {parent: sec, cast: false});
  // шесть строительных этапов: ступенчатые силуэты, большие — дальше, меньшие — ближе к зрителю
  const layers = [];
  for (let k = 5; k >= 0; k--) {
    const w = 3 + 1.4 * k, h = 1.2 + 0.35 * k, s = new THREE.Shape(), tiers = 4; s.moveTo(-w, 0);
    for (let i = 0; i < tiers; i++) { const wi = w * (1 - 0.18 * i), y1 = h * (i + 1) / tiers; s.lineTo(-wi, y1); s.lineTo(-w * (1 - 0.18 * (i + 1)), y1); }
    for (let i = tiers - 1; i >= 0; i--) { const wi = w * (1 - 0.18 * i), wn = w * (1 - 0.18 * (i + 1)), y1 = h * (i + 1) / tiers, y0 = h * i / tiers; s.lineTo(wn, y1); s.lineTo(wn, y0); s.lineTo(wi, y0); }
    s.lineTo(w, 0); s.closePath();
    const m = add(new THREE.ShapeGeometry(s), 'L' + k, 0, 0, 0.1 + (5 - k) * 0.06, {parent: sec, cast: false}); layers[k] = m;
  }
  const tuns = [[-6.5, 0.32, 5.5], [-2.2, 1.05, 4.2], [2.4, 0.62, 4.2]].map(([x, y, L], i) => { const g = new THREE.PlaneGeometry(1, 0.2); g.translate(0.5, 0, 0);
    const m = add(g, 'tunnel', x, y, 0.5, {parent: sec, cast: false}); m.userData.L = L; return m; });
  // церковь на макушке (задняя половина)
  { const cx = XC + 0.3, cz = ZC - 1.6, y = yc + HM - 0.08;
    box(2.6, 1.0, 1.0, 'churchY', cx, y + 0.5, cz, {r: 0.04}); box(2.7, 0.1, 1.1, 'white', cx, y + 1.02, cz, {r: 0.02});
    cyl(0.42, 0.42, 0.35, 'churchY', cx + 0.75, y + 1.2, cz, {seg: 12}); add(new THREE.SphereGeometry(0.44, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), 'tile', cx + 0.75, y + 1.37, cz);
    box(0.55, 1.9, 0.55, 'churchY', cx - 1.15, y + 0.95, cz + 0.1, {r: 0.03}); add(new THREE.ConeGeometry(0.36, 0.5, 4), 'tile', cx - 1.15, y + 2.15, cz + 0.1, {rot: [0, Math.PI / 4, 0]});
    for (const dx of [-0.4, 0, 0.4]) box(0.18, 0.36, 0.06, 'dark', cx + dx - 0.2, y + 0.5, cz + 0.52, {r: 0.01, cast: false});
    box(0.32, 0.5, 0.06, 'door', cx - 1.15, y + 0.25, cz + 0.4, {r: 0.01, cast: false}); }
  // деревья на склонах: на передней половине — в группе frontG
  { const r = rnd(41); for (let i = 0, n = 0; i < 400 && n < 26; i++) { const a = r() * Math.PI * 2, rr = lerp(4.2, 10.2, r()); const x = Math.sin(a) * rr, z = Math.cos(a) * rr;
      if (Math.abs(z) < 0.9) continue; const t = tree(XC + x, yc + hM(rr + 0.5) - 0.05, ZC + z, 0.45 + r() * 0.2, 0.32 + r() * 0.12, n + 500, {leafA: 'moundD'});
      if (z > 0) frontG.attach(t.g); n++; } }
  // город Чолула вокруг холма: пёстрые дома с плоскими крышами
  const winsMat = {emissive: 1, win: 1, ei: 0.7};
  { const r = rnd(21); let n = 0;
    for (let i = 0; i < 2000 && n < 46; i++) {
      const x = lerp(-58, -15, r()), z = lerp(-36, -4.2, r()), w = 1.3 + r() * 1.2, d = 1.3 + r() * 1.0, h = 0.8 + r() * 1.3;
      if (Math.hypot(x - XC, z - ZC) < RM + 1.6 + w * 0.7) continue; if (Math.abs(x + 8) < 6.5 && z > -18) continue;
      const y0 = S(x, z); box(w, h, d, ['hA', 'hB', 'hC', 'hD', 'hE'][n % 5], x, y0 + h / 2 - 0.05, z, {r: 0.04}); box(w + 0.08, 0.12, d + 0.08, 'white', x, y0 + h + 0.0, z, {r: 0.02});
      for (let c = 0; c < Math.max(1, Math.floor(w / 0.6)); c++) if (hash3(n, c, 2) > 0.3) box(0.26, 0.32, 0.05, 'glass', x - w / 2 + 0.4 + c * 0.6, y0 + h * 0.55, z + d / 2 + 0.03, {r: 0.01, cast: false, mat: winsMat});
      n++;
    } }
  { const r = rnd(31); for (let i = 0, n = 0; i < 300 && n < 16; i++) { const x = lerp(-58, -16, r()), z = lerp(-4.2, -0.6, r()); if (Math.abs(z + 1.8) < 1.9 || Math.abs(x - XC) < 14) continue; tree(x, S(x, z) - 0.03, z, 0.6 + r() * 0.3, 0.45 + r() * 0.2, n + 300); n++; } }
  // полосы ширины: жёлтая — основание Чолулы, белая — основание Хеопса (для сравнения)
  const zW = ZC + RM + 0.9;
  const barY = new THREE.Mesh(new THREE.BoxGeometry(1, 0.22, 0.3), new THREE.MeshBasicMaterial({color: '#ffd23a'})); barY.position.set(XC, yc + 0.32, zW); scene.add(barY);
  const barK = new THREE.Mesh(new THREE.BoxGeometry(1, 0.22, 0.3), new THREE.MeshBasicMaterial({color: '#f4f1ea'})); barK.position.set(XC, yc + 0.62, zW); scene.add(barK);
  const clouds = [cloud(sky, -24, 30, -50, 3.0, 51), cloud(sky, 12, 34, -60, 3.5, 52), cloud(sky, 36, 27, -46, 2.2, 53), cloud(sky, -44, 38, -70, 4.0, 54)];

  // q: b5..b2 — 0..0.55 растёт, 0.55..1 лента; c1 — лента Чолулы; wid — полосы ширины; cut — передняя половина уходит вниз; lay — этапы; tun — тоннели
  const animate = (q) => {
    const t = q.t;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    popoSmoke(t * 0.4, 1);
    for (const p of PYR) { const v = q[p.key] ?? 0, gr = sm(v / 0.55); const g = groups[p.key]; g.visible = gr > 0.003; g.scale.set(1, Math.max(0.001, gr), 1); tapes[p.key](sm((v - 0.55) / 0.45));
      if (p.key === 'b2') { queens.visible = gr > 0.003; queens.children.forEach((qg, i) => qg.scale.set(1, Math.max(0.001, sm((v - 0.2 - i * 0.08) / 0.3)), 1)); } }
    tapes.c1(sm(q.c1 ?? 0) * (1 - sm((q.cut ?? 0) / 0.3)));
    const wd = q.wid ?? 0, wy = sm(wd / 0.6), wk = sm((wd - 0.5) / 0.5);
    barY.visible = wy > 0.003; barY.scale.x = Math.max(0.001, (2 * RM) * wy); barK.visible = wk > 0.003; barK.scale.x = Math.max(0.001, 11.5 * wk);
    const cu = sm(q.cut ?? 0); frontG.position.y = yc - 4.6 * cu; frontG.visible = cu < 0.999; sec.visible = cu > 0.001;
    const ly = q.lay ?? 0; for (let k = 0; k < 6; k++) { const s = sm(ly * 6.5 - k * 1.05); layers[k].visible = s > 0.003; layers[k].scale.set(Math.max(0.001, s), Math.max(0.001, s), 1); }
    const tn = q.tun ?? 0; tuns.forEach((m, i) => { const s = sm(tn * 1.6 - i * 0.3); m.visible = s > 0.003; m.scale.x = Math.max(0.001, m.userData.L * s); });
    cars.forEach((c, i) => { const dir = i % 2 ? -1 : 1, u = ((t * 0.035 + i * 0.13) % 1 + 1) % 1; c.position.set(dir * lerp(-58, 58, u), 0.08, -1.8 + dir * 0.75); c.rotation.y = dir > 0 ? 0 : Math.PI; });
  };
  animate({t: 0});
  return {animate, T, wins: Kc.wins, lamps: Kc.lamps};
}
