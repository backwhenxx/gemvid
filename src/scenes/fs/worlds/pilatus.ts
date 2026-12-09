// @ts-nocheck
// Мир «Пилатус» (09.12): самая крутая зубчатая дорога (48 %). 1 ед. = 1 м (масштаб условный: виден участок ~260 м).
// Путь — группа TGp вдоль склона (локальный x — вдоль пути, y — нормаль, z — поперёк). Посередине — рейка Лохера:
// головка с зубьями в обе стороны; под вагоном две шестерни плашмя (оси по нормали) сжимают её с боков, диски-реборды под головкой.
// Вагон (красный, ступенчатый) едет по ГЛОБАЛЬНОМУ времени с ровной скоростью: xc = XC0 + V·t. Камеры rideX — от вагона.
// Внизу пути — сдвижной участок (трансбордер) со вторым вагоном: q.trav 0..1 сдвигает его на запасной путь.
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeKit, house, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 0.4;
const X0 = -110, Y0 = 2, TG = 0.48, TH = Math.atan(TG), CS = Math.cos(TH), SN = Math.sin(TH), LT = 262;
const XC0 = 44, V = 2.0;                       // вагон: старт и скорость (м/с)
const P = 2 * Math.PI * 0.3 / 10;              // шаг рейки = шаг шестерни (r 0.3, 10 зубьев)
const RP = 0.3, GZ = 0.44, GY = 0.27;          // шестерня: радиус, смещение от оси рейки, высота
const ZS = 4.6, TX0 = 182, TX1 = 196;            // запасной путь и сдвижной участок (локальный x)
const trackY = (x) => Y0 + (x - X0) * TG;
const loc = (lx, ly = 0, z = 0) => [X0 + lx * CS - ly * SN, Y0 + lx * SN + ly * CS, z];
export const xcAt = (t) => XC0 + V * t;
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const carP = (t) => loc(xcAt(t), 0, 0);
const ride = (off, lk = [0, 1.6, 0], fov = 40) => (t) => { const c = carP(t); return {pos: add3(c, off), look: add3(c, lk), fov}; };
// точка в системе вагона (локальные x вдоль пути, y по нормали) → мир
const carL = (t, lx, ly, z) => { const c = xcAt(t); return loc(c + lx, ly, z); };
const rideL = (lx, ly, z, tx, ty, tz, fov = 40) => (t) => ({pos: carL(t, lx, ly, z), look: carL(t, tx, ty, tz), fov});

// ── рельеф: долина с озером внизу, склон вдоль пути, гора за путём (z < 0), обрыв вперёд (z > 0)
const XT = X0 + LT * CS; // верх пути (≈126)
const base = (x) => x < X0 ? lerp(1.2, trackY(X0) - 0.6, sm((x - X0 + 22) / 22)) : x < XT ? trackY(x) - 0.6 : trackY(XT) - 0.6 + 2 * sm((x - XT) / 12);
export function S(x, z) {
  const b = base(x), n = vnoise(x * 0.05, 3, z * 0.05) - 0.5, n2 = vnoise(x * 0.17, 7, z * 0.17) - 0.5;
  const lx0 = (x - X0) / CS, flat = lx0 > TX0 - 16 && lx0 < TX1 + 16 ? 7.5 : 4.2; // у сдвижного участка полка шире (там запасной путь)
  let h;
  if (z < -4.2) { const d = -z - 4.2; h = b + d * 0.75 * (0.6 + 0.4 * sm((x + 60) / 80)) + 6 * n * sm(d / 8) + 2.2 * n2 * sm(d / 4); }
  else if (z > flat) { const d = z - flat; h = b - d * 0.42 + 4 * n * sm(d / 10) + 1.4 * n2 * sm(d / 4); h = Math.max(h, x < -125 ? -3 : 0.9 + 1.5 * n); }
  else h = b;
  { const lx = (x - X0) / CS; if (lx > TX0 - 1.5 && lx < TX1 + 1.5 && z > -2.6 && z < ZS + 2.6) h = Math.min(h, b - 1.4); }
  if (x < X0 - 14) h = lerp(h, x < -128 ? -3 : 1.2, sm((X0 - 14 - x) / 10) * sm((z + 30) / 8)); // берег и озеро
  // вершина: скальные зубцы за отелем
  h += 34 * Math.exp(-((x - 150) ** 2 + (z + 40) ** 2) / 900) + 22 * Math.exp(-((x - 105) ** 2 + (z + 70) ** 2) / 700);
  return h;
}
const TOPP = loc(LT, 0, 0);
export const T = {
  car: (t) => carL(t, 0, 2.2, 1.25),
  carNose: (t) => carL(t, 4.6, 2.4, 1.25),
  wheel: (t) => carL(t, 2.6, 0.35, 0.95),
  rack: (t) => carL(t, 7.6, 0.3, 0),
  gearR: (t) => carL(t, -0.4, GY, GZ + 0.2),
  flange: (t) => carL(t, 0.3, 0.17, GZ - 0.25),
  old: (t) => carL(t, -7.2, 0.95, 0),
  peak: [150, S(150, -40) + 1, -40],
  hotel: add3(TOPP, [14, 6, -6]),
  lake: [-160, 0.3, 10],
  trav: loc((TX0 + TX1) / 2, 1.6, ZS + 1.2),
  rail: (t) => carL(t, 7.2, 0.12, 0.85),
};
export const CAMS = {
  hook: rideL(7.5, 2.0, 7.2, 0.6, 1.7, 0, 42),
  hook2: rideL(10.5, 3.6, 12.5, 0.8, 1.9, 0, 40),
  wide: rideL(-20, 9, 21, 5, 2, -2, 40),
  wide2: {pos: [-175, 32, 72], look: [40, 92, -18], fov: 40},
  side: rideL(-2.5, 4.5, 16, 1.5, 1.4, 0, 40),
  wheels: rideL(4.2, 0.9, 4.6, 1.4, 0.35, 0.3, 40),
  rack: rideL(10.5, 1.6, 2.6, 5.5, 0.25, 0, 40),
  old: rideL(-4.6, 1.3, 3.0, -7.4, 0.55, 0, 40),
  old2: rideL(-5.0, 1.0, 2.5, -7.3, 0.7, 0, 40),
  gears: rideL(1.2, 0.62, 2.3, -0.1, 0.24, 0.1, 40),
  gearsTop: rideL(1.6, 1.05, 1.9, 0.0, 0.22, 0.0, 40),
  flange: rideL(0.9, 0.34, 2.0, 0.0, 0.18, 0.1, 40),
  back: rideL(-9, 4.5, 14, 0, 2, 0, 40),
  trav: {pos: loc(TX1 + 9, 7.5, 17), look: loc((TX0 + TX1) / 2, 1.0, 2.3), fov: 40},
  trav2: {pos: loc(TX1 + 6, 6, 12.5), look: loc((TX0 + TX1) / 2, 1.0, 3.2), fov: 40},
  fin: rideL(17, 9, 2.5, -60, -10, 0, 40),
  fin2: rideL(19, 12, 3.5, -70, -12, 0, 40),
  cover: rideL(9.5, 2.6, 9.5, 0.6, 1.8, 0, 40),
};

// ── геометрия шестерни (в плоскости xz, толщина по y)
function gearGeo(rr, rt, n, th) {
  const s = new THREE.Shape(), k = n * 4;
  for (let i = 0; i <= k; i++) { const a = (i / k) * Math.PI * 2, ph = ((i % 4) + 4) % 4; const r = ph === 0 || ph === 1 ? rt : rr;
    const aa = a - Math.PI / k; i ? s.lineTo(r * Math.cos(aa), r * Math.sin(aa)) : s.moveTo(r * Math.cos(aa), r * Math.sin(aa)); }
  const h = new THREE.Path(); h.absarc(0, 0, rr * 0.28, 0, Math.PI * 2, true); s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, {depth: th, bevelEnabled: false, curveSegments: 8}); g.translate(0, 0, -th / 2); g.rotateX(Math.PI / 2); g.computeVertexNormals();
  return g;
}

export function build(scene, sky) {
  const K = makeKit(scene, {grass: '#86ad5c', rockP: '#a49a8c', rockD: '#7d756c', bed: '#b8ad9a', rail: '#5a5f68', rackC: '#6c7480', gearC: '#c9a13a', flangeC: '#d9822b',
    carR: '#c4342b', carD: '#8f2620', cream: '#f2e6c8', roofC: '#59606b', ghost: '#ff8a3a', lakeB: '#4f8fa8', snowP: '#f4f6f8', station: '#efe3c6', stRoof: '#7b3b2e', pit: '#6f665a'});
  const {add, box, cyl, blob, fir, cloud, M} = K;
  if (scene.fog) { scene.fog.near = 230; scene.fog.far = 760; }

  // ── земля: сетка 360×230 м
  { const x0 = -230, x1 = 200, z0 = -150, z1 = 90, st = 2.2, nx = Math.round((x1 - x0) / st), nz = Math.round((z1 - z0) / st), Pp = [], I = [], C = [];
    const cG = new THREE.Color('#86ad5c'), cR = new THREE.Color('#857767'), cS = new THREE.Color('#eef2f4'), cB = new THREE.Color('#d7c9a2'), c = new THREE.Color();
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(x0, x1, i / nx), z = lerp(z0, z1, j / nz), y = S(x, z); Pp.push(x, y, z);
      const steep = Math.abs(S(x + 1, z) - S(x - 1, z)) + Math.abs(S(x, z + 1) - S(x, z - 1));
      c.copy(cG).lerp(cR, Math.min(0.9, sm((steep - 1.5) / 1.2) * 0.8 + sm((y - 75) / 30) * 0.5)); if (y > 175) c.lerp(cS, sm((y - 175) / 14) * 0.8); if (y < 1.6 && x < -118) c.copy(cB);
      c.offsetHSL(0, 0, (hash3(i, j, 4) - 0.5) * 0.04); C.push(c.r, c.g, c.b); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, cc = a + nx + 1, d = cc + 1; I.push(a, cc, b, b, cc, d); }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals();
    const m = M('white').clone(); m.vertexColors = true; m.color.set('#ffffff'); add(g, 'white', 0, 0, 0, {material: m, cast: false}); }
  // озеро (Альпнахерзе) и дальний берег
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), M('lakeB', {water: 1, opacity: 0.9, smooth: true})); m.geometry.rotateX(-Math.PI / 2); m.position.set(-480, 0, 0); m.renderOrder = 5; scene.add(m); }
  // дальние Альпы: гранёные горы со снежными шапками
  { const r = rnd(17); for (let i = 0; i < 16; i++) { const a = lerp(-1.9, 1.3, i / 15) + (r() - 0.5) * 0.1, R = 380 + r() * 90, x = -60 + Math.cos(a + Math.PI) * R, z = -Math.abs(Math.sin(a + Math.PI)) * R * 0.8 - 120;
      if (z > -160) continue; const h = 70 + r() * 70, w = 60 + r() * 40;
      add(blob(1, 300 + i, 0.18, 1.3, w, h, w * 0.8, 1), 'rockD', x, -10, z, {cast: false, recv: false});
      add(blob(1, 400 + i, 0.15, 1.3, w * 0.42, h * 0.32, w * 0.34, 1), 'snowP', x + w * 0.02, -10 + h * 0.8, z + w * 0.05, {cast: false, recv: false}); } }
  // скалы-«зубы» Пилатуса и камни
  { const r = rnd(23); for (const [x, z, s] of [[150, -40, 9], [140, -48, 7], [162, -34, 6], [104, -70, 7], [118, -62, 5]]) add(blob(s, 50 + x, 0.3, 1.1, 0.8, 1.6, 0.8, 1), 'rockP', x, S(x, z) + s * 0.6, z, {cast: true});
    for (let i = 0; i < 70; i++) { const x = lerp(-100, 140, r()), z = r() > 0.5 ? lerp(-60, -6, r()) : lerp(9, 50, r()); if (z > 0 && x > X0 + (TX0 - 30) * CS) continue; const s = 0.5 + r() * 1.8; add(blob(s, 90 + i, 0.3, 1.3, 1.2, 0.7, 1), r() > 0.5 ? 'rockP' : 'rockD', x, S(x, z) - 0.15, z, {rot: [0, r() * 6, 0]}); } }
  // ели ниже границы леса
  { const r = rnd(41); let n = 0; for (let i = 0; i < 3000 && n < 150; i++) { const x = lerp(-150, 60, r()), z = lerp(-90, 60, r()); if (z > -10 && z < 20 && x > X0 - 6) continue; if (z > 0 && x < X0 + 70 && x > X0 - 30) continue; if (x < -118 && z > -40) continue;
      const y = S(x, z); if (y > 55 || y < 1) continue; fir(x, y - 0.1, z, 1.6 + r() * 1.6, y > 40); n++; } }
  const clouds = [cloud(sky, -120, 150, -220, 9, 61), cloud(sky, 40, 175, -260, 11, 62), cloud(sky, 160, 140, -200, 8, 63), cloud(sky, -40, 120, -160, 6, 64)];

  // ── путь
  const TGp = new THREE.Group(); TGp.position.set(X0, Y0, 0); TGp.rotation.z = TH; scene.add(TGp);
  const Pa = (o = {}) => Object.assign({parent: TGp}, o);
  const track = (z, x0, x1, par = TGp) => {
    const L = x1 - x0, xm = (x0 + x1) / 2, o = {parent: par};
    box(L, 0.9, 3.0, 'bed', xm, -0.47, z, {...o, r: 0.05});
    for (const s of [-1, 1]) box(L, 0.14, 0.09, 'rail', xm, 0.05, z + s * 0.85, {...o, r: 0.01});
    box(L, 0.2, 0.05, 'rackC', xm, 0.11, z, {...o, r: 0.005});           // стенка рейки
    box(L, 0.1, 0.12, 'rackC', xm, 0.27, z, {...o, r: 0.01});            // головка
    const gs = [], tb = new THREE.BoxGeometry(P * 0.46, 0.1, 0.1);
    for (let k = Math.ceil(x0 / P); (k + 1) * P < x1; k++) for (const s of [-1, 1]) { const g = tb.clone(); g.translate((k + 0.5) * P, 0.27, z + s * 0.11); gs.push(g); }
    const tg = mergeGeometries(gs); add(tg, 'rackC', 0, 0, 0, o);
  };
  // основной путь (с разрывом на сдвижной участок), запасной путь рядом
  track(0, -4, TX0 - 0.05); track(0, TX1 + 0.05, LT + 4); track(ZS, TX0 - 6, TX0 - 0.05); track(ZS, TX1 + 0.05, TX1 + 6);
  for (const [x, d] of [[TX0 - 7.5, 1], [TX1 + 7.5, -1]]) { box(3.0, 1.2, 3.0, 'bed', x, -0.6, ZS, Pa({r: 0.05})); box(0.2, 0.9, 2.2, 'carD', x + d * 1.3, 0.45, ZS, Pa({r: 0.03})); } // упор в конце запасного
  // яма сдвижного участка
  box(TX1 - TX0 + 0.6, 0.3, ZS + 3.4, 'pit', (TX0 + TX1) / 2, -1.25, ZS / 2, Pa({r: 0.03}));
  for (const s of [-1, 1]) box(TX1 - TX0 + 1.2, 1.0, 0.3, 'bed', (TX0 + TX1) / 2, -0.5, ZS / 2 + s * (ZS / 2 + 1.85), Pa({r: 0.04}));
  for (const x of [TX0 + 1.5, (TX0 + TX1) / 2, TX1 - 1.5]) box(0.18, 0.08, ZS + 3.2, 'rail', x, -1.02, ZS / 2, Pa({r: 0.01}));
  const trav = new THREE.Group(); TGp.add(trav);
  track(0, TX0 + 0.05, TX1 - 0.05, trav);
  box(TX1 - TX0 - 0.2, 0.3, 3.2, 'carD', (TX0 + TX1) / 2, -0.78, 0, {parent: trav, r: 0.04});
  // столбы и вывеска станции внизу
  for (const [x, z, ry] of [[-121, -9, 0.2], [-134, 16, -0.3], [-140, 26, 0.1]]) { const hs = new THREE.Group(); hs.position.set(x, S(x, z) - 0.2, z); hs.rotation.y = ry; scene.add(hs); house(K, 0, -2.2, 2.2, {parent: hs, wall: 'station'}); hs.scale.setScalar(1.3); }

  // ── отель на вершине (Пилатус-Кульм): корпус-полукруг, крыша, башенка
  { const p = add3(TOPP, [14, 0, -7]), y = S(p[0], p[2]) - 0.5;
    add(new THREE.CylinderGeometry(9, 9, 9, 18, 1, false, Math.PI * 0.1, Math.PI * 1.1), 'station', p[0], y + 4.5, p[2], {});
    add(new THREE.CylinderGeometry(9.4, 9.4, 0.6, 18, 1, false, Math.PI * 0.1, Math.PI * 1.1), 'stRoof', p[0], y + 9.3, p[2], {});
    box(10, 12, 9, 'station', p[0] + 9, y + 6, p[2] - 6, {r: 0.1}); add(new THREE.ConeGeometry(7.6, 4, 4), 'stRoof', p[0] + 9, y + 14, p[2] - 6, {rot: [0, Math.PI / 4, 0]});
    for (let i = 0; i < 6; i++) box(0.9, 1.2, 0.2, 'glassDark', p[0] + 5 + i * 1.6, y + 8, p[2] - 1.38, {r: 0.02, cast: false});
    box(4, 2.6, 6, 'station', TOPP[0] + 3, TOPP[1] + 1.2, -4.2, {r: 0.06}); }

  // ── вагон: ступенчатый корпус (профиль в мировых x-y, ширина по z)
  const mkCar = (par) => {
    const g = new THREE.Group(); par.add(g);
    const L2 = 5.0, YB = 0.82, HC = 2.35, NC = 4, sh = new THREE.Shape();
    const bot = (lx) => [lx * CS - YB * SN, lx * SN + YB * CS];                 // низ корпуса по склону (в осях мира, от точки пути)
    const [ax, ay] = bot(-L2), [bx, by] = bot(L2); const steps = [];
    for (let i = 0; i < NC; i++) { const xa = lerp(ax, bx, i / NC), xb = lerp(ax, bx, (i + 1) / NC); steps.push([xa, xb, lerp(ay, by, (i + 1) / NC) + HC]); }
    sh.moveTo(ax, ay); sh.lineTo(bx, by);
    for (let i = NC - 1; i >= 0; i--) { const [xa, xb, top] = steps[i]; sh.lineTo(xb, top); sh.lineTo(xa, top); }
    sh.lineTo(ax, ay);
    const bg = new THREE.ExtrudeGeometry(sh, {depth: 2.3, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 1}); bg.translate(0, 0, -1.15);
    const body = add(bg, 'carR', 0, 0, 0, {parent: g});
    for (const [xa, xb, top] of steps) {
      box(xb - xa - 0.5, 0.95, 2.44, 'glassDark', (xa + xb) / 2, top - 0.95, 0, {parent: g, r: 0.04, cast: false});
      for (const f of [0.34, 0.67]) box(0.08, 0.97, 2.47, 'cream', lerp(xa + 0.25, xb - 0.25, f), top - 0.95, 0, {parent: g, r: 0.01, cast: false});
      box(xb - xa - 0.2, 0.16, 2.44, 'cream', (xa + xb) / 2, top - 1.62, 0, {parent: g, r: 0.03, cast: false});
      box(xb - xa + 0.06, 0.14, 2.5, 'roofC', (xa + xb) / 2, top + 0.1, 0, {parent: g, r: 0.04});
    }
    // ходовая — в осях пути
    const u = new THREE.Group(); u.rotation.z = TH; g.add(u);
    box(10.2, 0.16, 2.0, 'carD', 0, YB - 0.04, 0, {parent: u, r: 0.03});
    for (const x of [-3.6, 3.6]) { for (const s of [-1, 1]) { cyl(0.33, 0.33, 0.1, 'rail', x, 0.45, s * 0.85, {parent: u, rot: [Math.PI / 2, 0, 0], seg: 14}); cyl(0.38, 0.38, 0.03, 'rail', x, 0.45, s * 0.79, {parent: u, rot: [Math.PI / 2, 0, 0], seg: 14}); }
      cyl(0.06, 0.06, 1.9, 'rail', x, 0.45, 0, {parent: u, rot: [Math.PI / 2, 0, 0], seg: 6}); box(1.4, 0.3, 0.2, 'carD', x, 0.62, 1.02, {parent: u, r: 0.03}); box(1.4, 0.3, 0.2, 'carD', x, 0.62, -1.02, {parent: u, r: 0.03}); }
    // шестерни Лохера: две пары (спереди и сзади тележки) — показываем одну пару под серединой
    const gg = gearGeo(RP - 0.07, RP + 0.07, 10, 0.08), fg = new THREE.CylinderGeometry(0.4, 0.4, 0.045, 24);
    const gears = [];
    for (const s of [1, -1]) { const m = add(gg, 'gearC', 0, GY, s * GZ, {parent: u}); gears.push({m, s});
      const f = add(fg, 'flangeC', 0, 0.165, s * GZ, {parent: u}); gears.push({m: f, s, fl: 1});
      cyl(0.05, 0.05, 0.5, 'rackC', 0, 0.52, s * GZ, {parent: u, seg: 8}); box(0.5, 0.18, 0.5, 'carD', 0, 0.74, s * GZ, {parent: u, r: 0.03}); }
    return {g, body, gears};
  };
  const car = mkCar(scene), car2 = mkCar(trav);
  car2.g.rotation.z = -TH; car2.g.position.set((TX0 + TX1) / 2, 0, 0);
  // обычная шестерня сверху («как у других»): призрак позади вагона, на рейке
  const ghost = new THREE.Group(); TGp.add(ghost);
  const ghM = M('ghost').clone(); ghM.transparent = true; ghM.depthWrite = false;
  const og = new THREE.Mesh(gearGeo(0.36, 0.48, 12, 0.12), ghM); og.rotation.x = Math.PI / 2; ghost.add(og); og.renderOrder = 7;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 8), ghM); hub.rotation.x = Math.PI / 2; ghost.add(hub); hub.renderOrder = 7;
  // старая рейка-«лесенка» под призраком (зубья сверху)
  const lad = new THREE.Group(); TGp.add(lad); const ladM = ghM;
  { const gs = []; for (let k = 0; k < 14; k++) { const b = new THREE.BoxGeometry(0.1, 0.1, 0.16); b.translate((k - 7) * 0.24, 0.385, 0); gs.push(b); } const m = new THREE.Mesh(mergeGeometries(gs), ladM); m.renderOrder = 7; lad.add(m); }

  const Yc = new THREE.Color('#ffd23a'), rackM = M('rackC'), rackBase = rackM.color.clone(), gearM = M('gearC'), gearBase = gearM.color.clone(), flM = M('flangeC'), flBase = flM.color.clone();
  const animate = (q) => {
    const t = q.t ?? 0, xc = q.xc ?? xcAt(t);
    const p = loc(xc, 0, 0); car.g.position.set(p[0], p[1], 0);
    for (const {m, s, fl} of car.gears) m.rotation.y = s > 0 ? Math.PI / 2 + xc / RP : -Math.PI / 2 - xc / RP;
    // прозрачный корпус (видно ходовую)
    const xr = q.xray ?? 0; const bm = car.body.material; if (xr > 0.01 && !car.body.userData.cl) { car.body.material = bm.clone(); car.body.userData.cl = 1; }
    if (car.body.userData.cl) { const m = car.body.material; m.transparent = xr > 0.01; m.opacity = 1 - 0.6 * xr; m.depthWrite = xr < 0.5; }
    rackM.color.copy(rackBase).lerp(Yc, sm(q.hlRack ?? 0)); gearM.color.copy(gearBase).lerp(Yc, sm(q.hlGear ?? 0) * 0.6); flM.color.copy(flBase).lerp(Yc, sm(q.hlFl ?? 0));
    // призрак обычной шестерни: катится за вагоном, на jump выпрыгивает из зубьев и заваливается
    const go = q.ghost ?? 0, j = sm(q.jump ?? 0), gx = xc - 7.2; ghost.visible = lad.visible = go > 0.01; ghM.opacity = 0.85 * go;
    ghost.position.set(gx, 0.84 + 0.5 * j + 0.15 * Math.sin(j * Math.PI * 3) * j, 0); ghost.rotation.set(0, 0, -gx / 0.42 * (1 - j) + j * 2.2); ghost.rotation.x = 0.5 * j;
    lad.position.set(gx, 0, 0);
    trav.position.z = ZS * sm(q.trav ?? 0);
    clouds.forEach((c, i) => { c.userData.x0 ??= c.position.x; c.position.x = c.userData.x0 + t * (0.6 + 0.15 * i); });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
