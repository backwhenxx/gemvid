// @ts-nocheck
// Мир «Как устроен ледокол» (29.11): атомный ледокол «Арктика» в продольном разрезе (срез z=0 по диаметральной плоскости).
// 1 ед. = 4 м: длина 43 (173 м), полуширина 3.75 (30 м), осадка 2.75 (11 м), лёд 0.7 (2.8 м), толстый лёд 1.15.
// Корабль стоит на месте (камера привязана), лёд, дно и поле текут навстречу: q.s — пройденный путь, q.sm — максимум пути (для тарана назад).
// Каждая льдина: верх лежит на линии «под днищем» E(x) — нос наползает, льдина гнётся вниз, ломается на 3 куска,
// куски скользят под килем и всплывают за кормой. q.len — рулетка 173 м, q.conv — грузовое судно в канале.
import * as THREE from 'three';
import {makeKit, cutFace, rnd, sm, lerp, vnoise} from '../kit';

const FLOOR = -11, XS = -22, XB = 21.5, KEEL = -2.75, DECK = 1.05, BW = 3.9, SIDE = -4.45;
export function S(x, z) { return FLOOR + 0.6 * Math.sin(x * 0.09 + z * 0.05) + 0.8 * vnoise(x * 0.07, 3, z * 0.07); }
// профиль корпуса (локально)
const keel = (x) => x >= 17 ? (x - 17) * (1.6 / 4.5) : x >= 10 ? KEEL + (x - 10) * (2.75 / 7) : x >= -14 ? KEEL : KEEL + (-14 - x) * (1.75 / 8);
const deck = (x) => DECK + 0.55 * sm((x - 6) / 15.5);
const beam = (x) => x > 2 ? 3.75 * Math.sqrt(Math.max(0.006, 1 - Math.pow((x - 2) / 19.7, 2.2))) : x < -16 ? 3.75 - (-16 - x) * 0.06 : 3.75;

// путь корабля по времени (абсолютное t, без рывков на стыках сцен): ровный ход V, таран по озвучке —
// 32.7 упёрся в толстый лёд, 34.3 стоп, 36.2 отошёл назад, 37.6 разбег и удар, дальше снова ровный ход
export const V = 1.5;
const KN = [[32.7, 32.7 * V, V], [34.3, 32.7 * V + 0.9, 0], [36.2, 32.7 * V - 2.6, 0], [37.6, 32.7 * V + 2.55, V]];
export function sOf(t) {
  if (t <= KN[0][0]) return V * t;
  for (let i = 0; i < KN.length - 1; i++) { const [t0, s0, v0] = KN[i], [t1, s1, v1] = KN[i + 1]; if (t <= t1) { const T = t1 - t0, u = (t - t0) / T, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * s0 + (u3 - 2 * u2 + u) * T * v0 + (-2 * u3 + 3 * u2) * s1 + (u3 - u2) * T * v1; } }
  const L = KN[KN.length - 1]; return L[1] + V * (t - L[0]);
}
// ледяные плиты канала (лёд — в своей системе координат, на экране x - s); начинаются за кормой (уже пройденные)
const BL = [];
{ const r = rnd(7), ATH = 17.2 + KN[0][1]; let a = -34, nth = 0;
  for (let i = 0; i < 70; i++) { let thick = false, L = 2.2 + r() * 0.9, th = 0.7 + (r() - 0.5) * 0.06;
    if (a + L + 0.4 > ATH - 0.5 && nth < 3) { if (nth === 0) a = ATH; thick = true; nth++; L = 3.3 + r() * 0.5; th = 1.15; }
    BL.push({a, L, th, ob: 0.5 * L, hm: thick ? 0.95 : 0.42}); a += L + 0.38 * th + 0.06; } }

const camO = (p, l, fov = 40) => ({pos: p, look: l, fov});
export const CAMS = {
  hook: camO([27, 2.2, 10.5], [16.5, -0.2, -1.2]),
  bow: camO([25, 3.2, 14], [14.5, -0.4, -1.5]),
  wide: camO([46, 16, 40], [1, -1, -3]),
  side: camO([10, 7, 44], [3, -0.6, -2]),
  nose: camO([22.5, 1.0, 11], [16.5, -0.6, -0.5]),
  under: camO([17, -1.2, 12], [11, -2.0, -0.5]),
  stern: camO([-13, 1.2, 15], [-24, -1.2, -1]),
  reac: camO([4.5, 1.6, 10], [0.8, -1.2, -1.6]),
  ram: camO([30, 4.5, 17], [15, -0.2, -1.5]),
  conv: camO([-74, 9, 24], [-34, -0.6, -3]),
  mid2: camO([-26, 8, 38], [-42, -1, -3]),
  mid: camO([-8, 2.5, 30], [-18, -1.6, -1]),
  end: camO([-84, 17, 36], [-22, -1, -4]),
  cover: camO([27, 3, 12.5], [15.5, 0.2, -1.2]),
};
export const T = {
  bow: [18.5, 0.6, -0.2], ice: [22.5, 0.1, -0.6], nose: [16.8, -0.4, 0], under: [11.5, -3.0, -0.4], deep: [-2, -3.1, -0.4],
  react: [0.9, -0.9, -1.4], react2: [-0.9, -0.9, -1.4], ship: [6, 4.6, -1.5], len: [0, 2.6, 0.3], rubble: [-25, 0.1, -1.5], conv: [-50, 2.2, -1.2], ice2: [19.5, 0.05, -0.4], thin: [9.8, -3.2, -0.3], top: [9, 6.9, -1.5],
};

export function build(scene, sky) {
  const Kt = makeKit(scene, {hullR: '#b8473c', hullB: '#2f323c', deckC: '#7f8a86', sec: '#5b4a4c', secD: '#423a40', reactor: '#e7bf4c', gen: '#5f7f9c', ice: '#cfe8f5', snow: '#f6f9fc',
    sed: '#857f72', basalt: '#4f5260', seabed: '#6c6b60', mtn: '#8a95aa', cargoB: '#2f5f9a', boxA: '#e0773c', boxB: '#3f8fc4', boxC: '#6aa35a', boxD: '#d84a3a'});
  const {add, box, cyl, blob, cloud, M} = Kt;

  // ── корпус: сетка по шпангоутам, полусечение от киля (z=0) через скулу и борт к палубе (z=0)
  const hullGeo = (x0, x1, kf, df, bf, dx = 0.5) => {
    const P = [], G = [[], [], []]; // 0 — красный (подводный), 1 — чёрный борт, 2 — палуба
    const ring = (x) => { const k = kf(x), d = Math.max(df(x), k), b = bf(x), wl = Math.min(Math.max(0, k), d), bi = Math.min(k + Math.min(0.9, 0.35 * (d - k)), wl);
      return [[x, k, 0], [x, k, -0.55 * b], [x, bi, -b], [x, wl, -b], [x, d, -b], [x, d, 0]]; };
    const seg = [0, 0, 0, 1, 2], xs = []; for (let x = x0; x < x1 - 1e-6; x += dx) xs.push(x); xs.push(x1);
    for (let i = 0; i < xs.length - 1; i++) { const A = ring(xs[i]), B = ring(xs[i + 1]); for (let j = 0; j < 5; j++) G[seg[j]].push(A[j], B[j], B[j + 1], A[j], B[j + 1], A[j + 1]); }
    { const A = ring(x0); G[1].push(A[0], A[5], A[4], A[0], A[4], A[3], A[0], A[3], A[2], A[0], A[2], A[1]); } // транец
    const pos = [], g = new THREE.BufferGeometry(); let off = 0;
    G.forEach((tri, mi) => { tri.forEach((p) => pos.push(...p)); g.addGroup(off, tri.length, mi); off += tri.length; });
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
  };
  const DS = {side: THREE.DoubleSide};
  // корабль: pivot у кормы на ватерлинии, наклон (rotation.z) и подъём
  const ship = new THREE.Group(); ship.position.set(XS, 0, 0); scene.add(ship);
  const hull = new THREE.Group(); hull.position.set(-XS, 0, 0); ship.add(hull);
  { const m = new THREE.Mesh(hullGeo(XS, XB, keel, deck, beam), [M('hullR', DS), M('hullB', DS), M('deckC', DS)]); m.castShadow = true; m.receiveShadow = true; hull.add(m); }
  // сечение на срезе: двойное дно, форпик, ахтерпик, палубы — тёмная «сталь в разрезе» (z = −0.02)
  const capPoly = (pts, role) => { const sh = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); sh.closePath(); add(new THREE.ShapeGeometry(sh), role, 0, 0, -0.02, {parent: hull, cast: false, mat: DS}); };
  const IB = -2.3;
  { const top = [], bot = []; for (let x = XS + 3; x <= 12.001; x += 0.5) { top.push([x, Math.max(IB, keel(x) + 0.12)]); bot.push([x, keel(x)]); } capPoly([...bot, ...top.reverse()], 'secD'); }
  { const pts = []; for (let x = 12; x <= XB + 1e-6; x += 0.5) pts.push([x, keel(x)]); for (let x = XB; x >= 12 - 1e-6; x -= 0.5) pts.push([x, deck(x)]); capPoly(pts, 'sec'); }
  { const pts = []; for (let x = XS; x <= XS + 3 + 1e-6; x += 0.5) pts.push([x, keel(x)]); pts.push([XS + 3, deck(XS + 3)], [XS, deck(XS)]); capPoly(pts, 'sec'); }
  for (const [x0, x1, y] of [[XS + 3, 12, -0.85]]) box(x1 - x0, 0.14, 3.6, 'secD', (x0 + x1) / 2, y, -1.85, {parent: hull, cast: false, r: 0.01});
  { const pts = []; for (let x = XS + 3; x <= 12 + 1e-6; x += 0.5) pts.push([x, deck(x) - 0.16]); for (let x = 12; x >= XS + 3 - 1e-6; x -= 0.5) pts.push([x, deck(x)]); capPoly(pts, 'secD'); }
  box(XS + 3 > 0 ? 1 : 12 - XS - 3, 0.1, 3.45, 'concreteCut', (XS + 3 + 12) / 2, IB - 0.04, -1.8, {parent: hull, cast: false, r: 0.01}); // настил второго дна
  // внутренняя обшивка дальнего борта и переборки
  box(34, 3.2, 0.12, 'wall', -2.5, (IB + DECK) / 2, -3.55, {parent: hull, cast: false, r: 0.01});
  for (const x of [-16, -6.5, -3.2, 5.6, 12]) box(0.14, DECK - IB - 0.18, 3.5, 'concrete', x, (IB + DECK) / 2 - 0.08, -1.83, {parent: hull, cast: false, r: 0.01});
  // реакторный отсек: два реактора в защитных бочках
  for (const x of [-0.9, 2.3]) { cyl(0.72, 0.72, 1.25, 'concrete', x, IB + 0.63, -1.7, {parent: hull, seg: 14}); cyl(0.5, 0.5, 1.15, 'reactor', x, IB + 1.8, -1.7, {parent: hull, seg: 14}); cyl(0.56, 0.56, 0.16, 'metal', x, IB + 2.42, -1.7, {parent: hull, seg: 14});
    for (let k = 0; k < 4; k++) cyl(0.06, 0.06, 0.6, 'metal', x + 0.32 * Math.cos(k * 1.57), IB + 2.75, -1.7 + 0.32 * Math.sin(k * 1.57), {parent: hull, seg: 6}); }
  // машинное отделение: турбины, генераторы, валы к винтам
  for (const [x, w] of [[-12.8, 3.2], [-9.1, 2.6]]) { box(w, 1.0, 1.4, 'gen', x, IB + 0.55, -2.1, {parent: hull, r: 0.12}); cyl(0.45, 0.45, w * 0.8, 'metal', x, IB + 1.25, -2.1, {parent: hull, seg: 12, rot: [0, 0, Math.PI / 2]}); }
  box(1.6, 1.1, 1.2, 'gen', -4.9, IB + 0.6, -2.0, {parent: hull, r: 0.1});
  // жилые палубы в носу: каюты (окна-иллюминаторы на дальней стене)
  for (let x = 6.5; x < 11.5; x += 1.1) cyl(0.12, 0.12, 0.06, 'glassDark', x, 0.15, -3.47, {parent: hull, seg: 10, rot: [Math.PI / 2, 0, 0], cast: false});
  // валы и винты (три вала: средний ближе к срезу, бортовые глубже)
  const props = [];
  for (const [z, y] of [[-0.75, -1.85], [-2.5, -1.75]]) { cyl(0.11, 0.11, 7, 'metal', -17.8, y, z, {parent: hull, seg: 8, rot: [0, 0, Math.PI / 2]});
    const p = new THREE.Group(); p.position.set(-21.3, y, z); hull.add(p); for (let k = 0; k < 2; k++) add(new THREE.BoxGeometry(0.06, 0.95, 0.26), 'metal', 0, 0, 0, {parent: p, rot: [k * Math.PI / 2, 0, 0.35]});
    cyl(0.14, 0.14, 0.3, 'metal', 0, 0, 0, {parent: p, seg: 8, rot: [0, 0, Math.PI / 2]}); props.push(p); }
  box(1.2, 1.3, 0.1, 'hullR', -21.6, -1.55, -0.12, {parent: hull, r: 0.02}); // руль
  // надстройка (в носовой части, как у «Арктики»): ярусы, ходовой мостик с окнами, мачта
  const SZ = 3.1;
  for (const [x0, x1, y0, y1] of [[1.5, 13, deck(13) - 0.05, 2.2], [3, 12.6, 2.2, 3.1], [4.4, 12.2, 3.1, 3.95], [5.6, 12.8, 3.95, 4.75]]) box(x1 - x0, y1 - y0, SZ, 'white', (x0 + x1) / 2, (y0 + y1) / 2, -SZ / 2 - 0.02, {parent: hull, r: 0.04});
  for (const [x, y0] of [[13, 1.2], [12.6, 2.35], [12.2, 3.25], [12.8, 4.12]]) box(0.16, y0 > 4 ? 0.42 : 0.3, SZ - 0.4, 'glassDark', x + 0.08, y0 + 0.2, -SZ / 2 - 0.02, {parent: hull, cast: false, r: 0.02});
  for (let x = 2.4; x < 12.4; x += 1.0) for (const y of [1.65, 2.6, 3.5]) if (x > (y > 3 ? 4.8 : y > 2.4 ? 3.4 : 1.9)) box(0.42, 0.26, 0.16, 'glassDark', x, y, -SZ - 0.1, {parent: hull, cast: false, r: 0.02});
  cyl(0.12, 0.16, 2.6, 'white', 9, 6.05, -1.6, {parent: hull, seg: 8}); box(1.6, 0.14, 0.2, 'metal', 9, 6.9, -1.6, {parent: hull, r: 0.03}); box(0.7, 0.36, 0.5, 'red', 9, 5.0, -1.6, {parent: hull, r: 0.05});
  box(2.0, 0.9, 1.4, 'white', 0, deck(0) + 0.45, -1.9, {parent: hull, r: 0.05}); // вентиляционный блок реакторов
  // корма: вертолётная площадка, кран
  cyl(2.0, 2.0, 0.14, 'deckC', -18.6, deck(-18.6) + 0.12, -1.95, {parent: hull, seg: 16}); cyl(1.6, 1.6, 0.03, 'jarA', -18.6, deck(-18.6) + 0.205, -1.95, {parent: hull, seg: 16, cast: false});
  cyl(1.35, 1.35, 0.04, 'deckC', -18.6, deck(-18.6) + 0.22, -1.95, {parent: hull, seg: 16, cast: false});
  cyl(0.18, 0.22, 1.6, 'jarA', -13.5, deck(-13.5) + 0.8, -2.6, {parent: hull, seg: 8}); box(3.2, 0.2, 0.22, 'jarA', -12.2, deck(-13.5) + 1.6, -2.6, {parent: hull, rot: [0, 0, 0.35], r: 0.04});
  // фальшборт-леера: сплошная полоса (тонкие стойки рябят)

  // ── мир, который течёт навстречу (группа move.x = −s)
  const move = new THREE.Group(); scene.add(move);
  const X0 = -110, X1 = 290;
  { const g0 = new THREE.Group(); move.add(g0); const K2 = {...Kt, add: (geo, role, x, y, z, o = {}) => add(geo, role, x, y, z, {...o, parent: g0})};
    cutFace(K2, ['sed', 'basalt'], (k, x) => S(x, 0) - [0, 1.2, 40][k], X0, X1, [], 0, 0.5);
    const xs = [], zs = []; for (let x = X0; x <= X1 + 1e-6; x += 1) xs.push(x); for (let z = 0; z >= -150 - 1e-6; z -= z > -12 ? 1 : 4) zs.push(z);
    const P = [], I = []; for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) P.push(xs[i], S(xs[i], zs[j]), zs[j]);
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + 1, c = a + xs.length, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const ng = g.toNonIndexed(); ng.computeVertexNormals(); add(ng, 'seabed', 0, 0, 0, {cast: false, parent: g0});
    const r = rnd(3); for (let i = 0; i < 70; i++) { const x = lerp(X0, X1, r()), z = -1 - r() * 30; add(blob(0.3 + r() * 0.5, 40 + i, 0.3), 'basalt', x, S(x, z) + 0.1, z, {parent: g0, cast: false}); } }
  // поле льда по сторонам канала: снег сверху, лёд по бокам, торосы и заструги
  { const sh = new THREE.Shape(); sh.moveTo(X0, 0); sh.lineTo(X1, 0); sh.lineTo(X1, 200); sh.lineTo(X0, 200); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {depth: 0.7, bevelEnabled: false}); g.rotateX(-Math.PI / 2); g.translate(0, -0.63, SIDE);
    const m = new THREE.Mesh(g, [M('snow'), M('ice')]); m.receiveShadow = true; move.add(m);
    const r = rnd(21);
    for (let i = 0; i < 150; i++) { const x = lerp(X0 + 10, X1 - 10, r()), z = SIDE - 1.5 - r() * r() * 70, n = 2 + Math.floor(r() * 4);
      for (let k = 0; k < n; k++) add(blob(0.35 + r() * 0.5, 300 + i * 7 + k, 0.3, 1.4, 1.2, 0.8, 1.1, 0), r() < 0.6 ? 'snow' : 'ice', x + k * 0.6, 0.1 + r() * 0.1, z + (r() - 0.5) * 0.8, {parent: move, cast: z > -25, rot: [r() * 3, r() * 3, r() * 3]}); }
    for (let i = 0; i < 70; i++) { const x = lerp(X0, X1, r()), z = SIDE - 0.8 - r() * 40; add(blob(0.8 + r() * 0.8, 600 + i, 0.15, 1.2, 1.6, 0.18, 0.7, 0), 'snowShade', x, 0.08, z, {parent: move, cast: false, rot: [0, r() * 3, 0]}); } }
  // дальний берег (Новая Земля) и айсберги на горизонте — неподвижны
  { const r = rnd(5); for (let i = 0; i < 22; i++) { const x = lerp(-260, 260, i / 21) + (r() - 0.5) * 14, h = 8 + r() * 14, rr = 10 + r() * 8, z = -230 - r() * 30;
      add(new THREE.ConeGeometry(rr, h, 6), 'mtn', x, h / 2 - 0.5, z, {cast: false, rot: [0, r() * 3, 0]}); add(new THREE.ConeGeometry(rr * 0.5, h * 0.5, 6), 'snow', x, h * 0.75 - 0.45, z, {cast: false, rot: [0, r() * 3, 0]}); }
    box(560, 1.0, 60, 'snow', 0, -0.5, -232, {cast: false, r: 0.1}); }

  // плиты канала — каждая из 3 кусков (полосы по z с рваными границами)
  const edge = (a, b, n, amp, seed) => { const r = rnd(seed), out = []; for (let i = 1; i < n; i++) { const t = i / n; out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t) + (r() - 0.5) * amp]); } return out; };
  const iceMats = [M('snow'), M('ice')];
  const chunks = [];
  BL.forEach((b, i) => {
    const s1 = 1.3 + (rnd(i + 9)() - 0.5) * 0.3, s2 = 2.6 + (rnd(i + 19)() - 0.5) * 0.3;
    const lA = [[0, s1], ...edge([0, s1], [b.L, s1], 5, 0.35, i * 3 + 1), [b.L, s1]], lB = [[0, s2], ...edge([0, s2], [b.L, s2], 5, 0.35, i * 3 + 2), [b.L, s2]];
    const polys = [[[0, 0], [b.L, 0], ...[...lA].reverse()], [...lA, ...[...lB].reverse()], [...lB, [b.L, BW], [0, BW]]];
    polys.forEach((poly, k) => {
      let cx = 0, cs = 0; poly.forEach(([x, s]) => { cx += x; cs += s; }); cx /= poly.length; cs /= poly.length;
      const sh = new THREE.Shape(); poly.forEach(([x, s], j) => (j ? sh.lineTo(x - cx, s - cs) : sh.moveTo(x - cx, s - cs))); sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, {depth: b.th, bevelEnabled: false}); g.rotateX(-Math.PI / 2); g.translate(0, -b.th / 2, 0);
      const m = new THREE.Mesh(g, iceMats); m.castShadow = true; m.receiveShadow = true; scene.add(m);
      const r = rnd(i * 11 + k); chunks.push({m, b, i, k, cx, cz: -cs, jr: (r() - 0.5) * 0.5, jz: -0.15 - r() * 0.25});
    });
  });

  // ── вода на срезе: полоса от дна до min(0, низ корпуса); верх/низ обновляются по кадру
  const WX0 = -95, WX1 = 95, WDX = 0.25, NC = Math.round((WX1 - WX0) / WDX);
  const cutMat = new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4});
  const wPos = new Float32Array(NC * 18), wCol = new Float32Array(NC * 18);
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(wPos, 3)); wg.setAttribute('color', new THREE.BufferAttribute(wCol, 3));
  const wm = new THREE.Mesh(wg, cutMat); wm.renderOrder = 6; wm.frustumCulled = false; scene.add(wm);
  const ct = new THREE.Color('#8fd2ea'), cb = new THREE.Color('#123866'), cc = new THREE.Color();
  // гладь: не заходит внутрь открытого корпуса — канал только за кормой и перед носом, полоса у кромки поля, остальное под полем
  const wM = M('water', {water: 1, opacity: 0.92, smooth: true});
  for (const [x0, x1, z0, z1] of [[-300, XS - 0.05, -0.05, SIDE + 0.01], [17.3, 300, -0.05, SIDE + 0.01], [-300, 300, -3.8, SIDE + 0.01], [-300, 300, SIDE, -300]]) {
    const g = new THREE.PlaneGeometry(x1 - x0, Math.abs(z1 - z0)); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, wM); m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); m.renderOrder = 5; scene.add(m); }

  // ── рулетка 173 м (над палубой, перед срезом) и грузовое судно в канале
  const ym = new THREE.MeshBasicMaterial({color: '#ffd23a'});
  const rg = new THREE.Group(); rg.position.set(XS, 5.6, 0.3); scene.add(rg);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1, 0.16, 0.1).translate(0.5, 0, 0), ym); rg.add(bar);
  const t0 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, 0.1), ym); rg.add(t0); const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, 0.1), ym); rg.add(t1);
  const cargo = new THREE.Group(); scene.add(cargo);
  { const ck = (x) => x > 13 ? -1.8 + (x - 13) * 1.0 : x < -12 ? -1.8 + (-12 - x) * 0.4 : -1.8, cd = () => 0.9, cbm = (x) => x > 8 ? 2.6 * Math.sqrt(Math.max(0.01, 1 - ((x - 8) / 7.3) ** 2)) : 2.6;
    const m = new THREE.Mesh(hullGeo(-15, 15.2, ck, cd, cbm), [M('hullR', DS), M('cargoB', DS), M('deckC', DS)]); m.castShadow = true; cargo.add(m);
    { const pts = []; for (let x = -15; x <= 15.2 + 1e-6; x += 0.5) pts.push([x, ck(x)]); for (let x = 15.2; x >= -15 - 1e-6; x -= 0.5) pts.push([x, 0.9]); const sh = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); sh.closePath(); add(new THREE.ShapeGeometry(sh), 'sec', 0, 0, -0.02, {parent: cargo, cast: false, mat: DS}); }
    box(4, 3.0, 2.3, 'white', -12, 0.9 + 1.5, -1.17, {parent: cargo, r: 0.05}); box(0.12, 0.35, 1.9, 'glassDark', -9.94, 3.3, -1.17, {parent: cargo, cast: false, r: 0.02});
    cyl(0.4, 0.45, 1.2, 'red', -13, 4.4, -1.2, {parent: cargo, seg: 10});
    const cols = ['boxA', 'boxB', 'boxC', 'boxD']; const r = rnd(8);
    for (let x = -8.6; x < 11; x += 1.55) for (let z = 0; z < 2; z++) for (let y = 0; y < 1 + Math.floor(r() * 3); y++) box(1.45, 0.62, 1.05, cols[Math.floor(r() * 4)], x, 0.9 + 0.33 + y * 0.64, -0.6 - z * 1.12, {parent: cargo, r: 0.03}); }
  const clouds = [cloud(sky, -60, 24, -150, 4.5, 51), cloud(sky, -10, 28, -170, 5, 52), cloud(sky, 40, 23, -140, 3.8, 53), cloud(sky, 90, 27, -160, 4.6, 54), cloud(sky, 140, 25, -180, 5, 55)];

  const animate = (q) => {
    const t = q.t ?? 0, s = q.s ?? sOf(t); let smax = s; if (q.s === undefined) for (let u = 0; u < t; u += 0.05) smax = Math.max(smax, sOf(u)); else smax = Math.max(s, q.sm ?? s);
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 - t * (0.25 + 0.06 * i); });
    move.position.x = -s;
    // подъём носа: от плиты, на которую наползаем, и спад после разлома
    let h = 0;
    for (const b of BL) { const o = 17.2 - (b.a - s), om = 17.2 - (b.a - smax); let f = 0;
      if (om >= b.ob) f = b.hm * (1 - sm((om - b.ob) / 0.7)); else if (o > 0) f = b.hm * sm(o / b.ob); h = Math.max(h, f); }
    const th = h / (17.2 - XS) + 0.004 * Math.sin(t * 0.9);
    ship.rotation.z = th; ship.position.y = 0.03 * Math.sin(t * 0.7);
    props.forEach((p, i) => (p.rotation.x = t * 6 + i));
    const hb = (x) => keel(x) + (x - XS) * th + ship.position.y; // низ корпуса по диаметральной (малый угол)
    // E(x): линия, под которую уходит лёд (верх льдины)
    const E = (x) => { if (x > XB + 0.3) return 0.07; if (x >= 10) return Math.min(0.07, hb(x)); if (x >= XS) return KEEL + (x - XS) * th + ship.position.y;
      return Math.min(0.07, KEEL + ship.position.y + (XS - x) * 0.42); };
    // вода на срезе
    for (let c = 0; c < NC; c++) { const xa = WX0 + c * WDX, xb = xa + WDX;
      const ta = xa >= XS && xa <= XB ? Math.min(0, hb(xa)) : 0, tb = xb >= XS && xb <= XB ? Math.min(0, hb(xb)) : 0;
      const ba = S(xa + s, 0), bb = S(xb + s, 0), o = c * 18; const V = [[xa, ba], [xb, bb], [xb, tb], [xa, ba], [xb, tb], [xa, ta]];
      V.forEach(([x, y], j) => { wPos[o + j * 3] = x; wPos[o + j * 3 + 1] = y; wPos[o + j * 3 + 2] = 0; cc.copy(cb).lerp(ct, Math.max(0, Math.min(1, 1 + y / 11)) ** 1.3); wCol[o + j * 3] = cc.r; wCol[o + j * 3 + 1] = cc.g; wCol[o + j * 3 + 2] = cc.b; }); }
    wg.attributes.position.needsUpdate = true; wg.attributes.color.needsUpdate = true;
    // плиты
    const eps = 0.06;
    for (const c of chunks) {
      const b = c.b, xn = b.a - s, xf = xn + b.L;
      if (xf < -70 || xn > 70) { c.m.visible = false; continue; }
      const yn = E(xn) - eps, yf = E(xf) - eps; let sl = (yf - yn) / b.L, low = 0;
      for (let u = 0; u <= 1.0001; u += 0.1) { const x = xn + u * b.L; low = Math.max(low, yn + sl * u * b.L - (E(x) - eps)); }
      const al = Math.atan(sl), xc = xn + c.cx, ytop = yn - low + sl * c.cx;
      const om = 17.2 - (b.a - smax), br = sm((om - b.ob) / 0.8); // разлом: куски чуть расходятся
      const rub = sm((XS - 3 - xc) / 5); // всплыли за кормой
      const melt = 1 - sm((-27 - xc) / 6);
      c.m.visible = melt > 0.02;
      c.m.position.set(xc, ytop - b.th / (2 * Math.cos(al)), c.cz + (c.k ? c.jz * br : 0) * (1 - rub) + (c.jz - 0.2) * rub);
      c.m.rotation.set(0, (c.k ? c.jr * 0.25 * br : 0) + c.jr * rub, al);
      c.m.scale.setScalar(Math.max(0.01, melt));
    }
    // рулетка
    const R = sm(q.len ?? 0); rg.visible = R > 0.003; bar.scale.x = Math.max(0.001, (XB - XS) * R); t1.position.x = (XB - XS) * R;
    rg.position.y = 5.6 + (XB - XS) * R * th * 0.5;
    // грузовое судно
    const cv = sm((t - 35) / 9); cargo.position.set(lerp(-85, -50, cv), 0.03 * Math.sin(t * 0.8 + 1), 0);
  };
  animate({t: 0});
  return {animate, T, wins: Kt.wins, lamps: Kt.lamps};
}
