// @ts-nocheck
// Мир «Резервуар с плавающей крышей» (07.12, «Разберём!»). 1 ед. = 4 м. Структура — как vodbash.ts.
// В центре РВСПК-50000 в разрезе (Ø 60,7 м → R 7.6, высота 18 м → 4.5): нефть, плавающая крыша (полая кольцевая понтонная коробка,
// дека, затвор, ноги-опоры, сток со шлангом сквозь нефть, катучая лестница, направляющая стойка). Вокруг — земляной вал (обвалование).
// Слева — обычный бак со стационарной конусной крышей в разрезе: над нефтью пары, дыхательный клапан «выдыхает».
// Сзади — резервуарный парк (белые баки), эстакада труб, насосная, холмы с елями.
// q: t, L (уровень нефти в большом баке, ед.), fill (бусины нефти во вводе 0..1), fdir (+1 внутрь, −1 наружу),
//    FL (уровень в обычном баке), fvap (пары в обычном 0..1), puff (выдох клапана 0..1), rain (дождь 0..1), drain (вода по шлангу 0..1),
//    vap (пары под севшей крышей 0..1), dim (размерные линии 0..1), seal (подсветка затвора 0..1 — жёлтая риска)
import * as THREE from 'three';
import {makeKit, cutFace, ground, hills, house, rnd, sm, lerp, vnoise} from '../kit';

export const NEAR = 0.5;
export function S(x, z) {
  return 1.2 * sm((-z - 30) / 14) * (0.6 + 0.4 * Math.sin(x * 0.09)) + 0.03 * Math.sin(x * 0.7 + z * 0.5) * sm((-z - 14) / 4);
}
const BOT = -30;
const B = [() => 0, () => -0.25, (x) => -1.2 - 0.1 * Math.sin(x * 0.3), (x) => -3.2 + 0.25 * Math.sin(x * 0.17 + 1), (x) => -8.5 + 0.4 * Math.sin(x * 0.21 + 2), () => BOT];
const LAYERS = ['grass', 'soil', 'sand', 'clay', 'rock'];
const R = 7.6, H = 4.5, FLOOR = 0.32;               // большой бак
const FX = -18, FR = 3.2, FH = 4;                    // обычный бак
const BR0 = 10.4, BR1 = 12.6, BH = 0.5;              // вал
const PW = 0.42, PH = 0.26, LEG = 0.5;               // понтон: ширина, высота; ноги

export const T = {
  roof: [3.2, 3.3, -1.2], oil: [-3.5, 1.6, 0.05], pontoon: [R - 0.32, 3.1, 0], seal: [R - 0.08, 3.25, -0.2], legs: [-2.4, 2.4, -0.6],
  sump: [0, 3.25, -0.6], hose: [3.6, 1.6, -0.6], valve: [R + 0.75, FLOOR + 0.25, -0.6], ladder: [1.6, 4.2, -5], pole: [-3, 4.9, -2],
  fixed: [FX, FH + 0.4, -0.5], fvap: [FX - 1.2, 3.6, 0.05], breather: [FX, FH + 0.85, -0.3], berm: [BR0 + 1.1, BH + 0.05, 0],
  wall: [-R, 3.8, 0], foam: [-4.2, H + 0.35, -6.3], dimW: [0, H + 0.95, 0.3], dimH: [R + 1.25, 2.4, 0.3], gap: [-1.5, 0.75, 0.05],
};
export const CAMS = {
  hook: {pos: [5.5, 7.2, 12.5], look: [3, 3.3, -2], fov: 40},
  hook2: {pos: [2.5, 7.8, 20], look: [1.5, 3.0, -2.5], fov: 40},
  wide: {pos: [-1, 14, 24], look: [-1, 0.8, -3.5], fov: 55},
  fixed: {pos: [-15.5, 6.2, 14], look: [-17.5, 2.8, -1], fov: 40},
  fixed2: {pos: [-16.5, 7.2, 11], look: [-18, 3.6, -1], fov: 40},
  roofC: {pos: [5.2, 5.6, 8], look: [4.6, 3.1, -1.2], fov: 40},
  seal: {pos: [8.6, 4.6, 5], look: [7.3, 3.2, -0.8], fov: 40},
  rain: {pos: [3.2, 6.6, 14], look: [3, 2.4, -1.5], fov: 40},
  empty: {pos: [1, 3.6, 15], look: [0.5, 1.2, -1.5], fov: 40},
  gap: {pos: [-1, 2.0, 9], look: [-1, 0.6, -1.5], fov: 40},
  berm: {pos: [9, 11, 24], look: [6, 0.8, -3], fov: 40},
  final: {pos: [-4, 16, 27], look: [-3, 0.6, -5], fov: 55},
  cover: {pos: [5, 7.4, 13.5], look: [2.6, 3.2, -2], fov: 40},
};

export function build(scene, sky) {
  const K = makeKit(scene, {grass: '#9cc46a', tankW: '#ece8de', tankCut: '#7d8790', oil: '#2e231b', oilTop: '#4a3628', deck: '#a7afb6', pont: '#c9cfd4',
    rubber: '#2d2e33', foam: '#c9463a', lvl: '#f2c230', vapor: '#d9d58f', drop: '#3f95dd', puddle: '#6fb2e6', rail: '#59626b', gravel: '#b8ae9c', pumpB: '#3d77c9'});
  const {add, box, cyl, pipe, fir, tree, cloud, blob} = K;
  const DS = {side: THREE.DoubleSide};
  const X0 = -60, X1 = 60, Z0 = -42;
  cutFace(K, LAYERS, (k, x) => B[k](x), X0, X1, []);
  ground(K, S, 'grass', X0, X1, Z0);
  hills(K, 'hillMid', -41.5, -80, (x, z) => S(x, -42) - 0.3 + 6 * sm((-z - 42) / 26) * (0.55 + 0.45 * Math.sin(x * 0.06 + 0.8)) + 0.8 * vnoise(x * 0.15, 0, z * 0.15), 3);
  hills(K, 'hillFar', -76, -170, (x, z) => 4 + 15 * sm((-z - 76) / 60) * (0.55 + 0.45 * Math.sin(x * 0.04 + 2.5)) + 1.6 * vnoise(x * 0.08, 3, z * 0.08), 5);
  // камни в глине
  { const r = rnd(5); for (let i = 0, n = 0; i < 400 && n < 26; i++) { const x = lerp(-34, 34, r()), y = lerp(-2.8, -1.5, r()), rr = 0.12 + r() * 0.16; add(blob(rr, n * 3 + 1, 0.25, 1.3, 1.3, 0.8, 0.5), 'stone', x, y, 0.02, {cast: false, rot: [0, 0, r() * 3]}); n++; } }

  const half = (r, h, role, x, y, z, seg = 32, o = {}) => cyl(r, r, h, role, x, y, z, Object.assign({open: true, ts: Math.PI / 2, tl: Math.PI, seg, mat: DS}, o));
  const halfDisc = (r, role, x, y, z, seg = 32, o = {}) => { const g = new THREE.CircleGeometry(r, seg, 0, Math.PI); g.rotateX(-Math.PI / 2); return add(g, role, x, y, z, Object.assign({cast: false, mat: DS}, o)); };
  const halfRing = (r, tube, role, x, y, z, o = {}) => add(new THREE.TorusGeometry(r, tube, 5, 40, Math.PI).rotateX(-Math.PI / 2), role, x, y, z, Object.assign({cast: false}, o));

  // ── вал (обвалование): задняя половина кольца + трапеции на срезе; гравий внутри
  { const prof = [new THREE.Vector2(BR0, -0.05), new THREE.Vector2(BR0 + 0.75, BH), new THREE.Vector2(BR1 - 0.75, BH), new THREE.Vector2(BR1, -0.05)];
    add(new THREE.LatheGeometry(prof, 48, Math.PI / 2, Math.PI), 'grass', 0, 0, 0, {mat: DS});
    const sh = new THREE.Shape(); sh.moveTo(0, -0.05); sh.lineTo(0.75, BH); sh.lineTo(BR1 - BR0 - 0.75, BH); sh.lineTo(BR1 - BR0, -0.05); sh.closePath();
    for (const s of [-1, 1]) { const g = new THREE.ShapeGeometry(sh); const m = add(g, 'soil', BR0, 0, 0.01, {cast: false, mat: DS}); if (s < 0) { m.scale.x = -1; m.position.x = -BR0; } }
    halfDisc(BR0 + 0.1, 'gravel', 0, 0.03, 0, 48); }

  // ── большой бак: фундаментное кольцо, днище, стенка (задняя половина), срез стенки, верхняя площадка, ветровое кольцо
  half(R + 0.25, FLOOR, 'concrete', 0, FLOOR / 2, 0, 40, {open: false});
  box(2 * R + 0.5, FLOOR, 0.05, 'concreteCut', 0, FLOOR / 2, -0.02, {r: 0.005, cast: false});
  halfDisc(R, 'tankCut', 0, FLOOR + 0.01, 0, 40);
  half(R, H - FLOOR, 'tankW', 0, (H + FLOOR) / 2, 0, 48);
  for (const s of [-1, 1]) box(0.09, H - FLOOR, 0.06, 'tankCut', s * (R - 0.03), (H + FLOOR) / 2, -0.03, {r: 0.005, cast: false});
  // пояса листов (накладки по стенке снаружи — выступают на 0.02 как обручи, видны швы)
  for (let i = 1; i < 6; i++) halfRing(R + 0.012, 0.012, 'tankCut', 0, FLOOR + i * (H - FLOOR) / 6, 0);
  add(new THREE.RingGeometry(R, R + 0.32, 40, 1, 0, Math.PI).rotateX(-Math.PI / 2), 'rail', 0, H - 0.45, 0, {mat: DS, cast: false}); // ветровое кольцо
  add(new THREE.RingGeometry(R, R + 0.28, 40, 1, 0, Math.PI).rotateX(-Math.PI / 2), 'rail', 0, H + 0.02, 0, {mat: DS, cast: false}); // площадка по верху
  for (let i = 0; i <= 20; i++) { const a = Math.PI * i / 20; box(0.035, 0.32, 0.035, 'rail', Math.cos(a) * (R + 0.24), H + 0.18, -Math.sin(a) * (R + 0.24), {r: 0.005, cast: false}); }
  halfRing(R + 0.24, 0.02, 'rail', 0, H + 0.34, 0);
  // пеногенераторы (красные короба по верху)
  for (const a of [0.55, 1.2, 1.95, 2.6]) { const x = Math.cos(a) * (R + 0.18), z = -Math.sin(a) * (R + 0.18); box(0.3, 0.36, 0.3, 'foam', x, H - 0.25, z, {r: 0.03, rot: [0, Math.PI / 2 - a, 0]}); }
  // наружная лестница-стремянка на левом срезе + клетка
  { const lx = -R - 0.22, lz = -0.55; for (const dz of [-0.13, 0.13]) box(0.035, H, 0.035, 'rail', lx, H / 2, lz + dz, {r: 0.005, cast: false});
    for (let y = 0.3; y < H; y += 0.22) box(0.03, 0.03, 0.26, 'rail', lx, y, lz, {r: 0.005, cast: false}); }
  // направляющая стойка (крышу не крутит)
  cyl(0.08, 0.08, H + 0.5 - FLOOR, 'rail', -3, (H + 0.5 + FLOOR) / 2, -2, {seg: 10});
  // ввод трубы (патрубок) и задвижка
  const NZ = -4.5, NX = -Math.sqrt(R * R - NZ * NZ);

  // ── нефть: тело (задняя полуцилиндрическая стенка + передняя плоскость) и зеркало
  const oilM = new THREE.MeshStandardMaterial({color: '#2e231b', transparent: true, opacity: 0.86, roughness: 0.35, depthWrite: false, side: THREE.DoubleSide});
  const oBody = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.04, R - 0.04, 1, 40, 1, true, Math.PI / 2, Math.PI), oilM); oBody.renderOrder = 5; scene.add(oBody);
  const oFront = new THREE.Mesh(new THREE.PlaneGeometry(2 * (R - 0.04), 1), oilM); oFront.position.z = 0.025; oFront.renderOrder = 5; scene.add(oFront);
  const oTopG = new THREE.CircleGeometry(R - 0.04, 40, 0, Math.PI); oTopG.rotateX(-Math.PI / 2);
  const oTop = new THREE.Mesh(oTopG, new THREE.MeshStandardMaterial({color: '#4a3628', roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide})); oTop.renderOrder = 6; scene.add(oTop);
  // пары под севшей крышей
  const vapM = new THREE.MeshStandardMaterial({color: '#d9d58f', transparent: true, opacity: 0, roughness: 1, depthWrite: false, side: THREE.DoubleSide});
  const vBody = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.06, R - 0.06, 1, 40, 1, true, Math.PI / 2, Math.PI), vapM); vBody.renderOrder = 7; scene.add(vBody);
  const vFront = new THREE.Mesh(new THREE.PlaneGeometry(2 * (R - 0.06), 1), vapM); vFront.position.z = 0.03; vFront.renderOrder = 7; scene.add(vFront);
  const vapBlobs = []; { const r = rnd(31); for (let i = 0; i < 16; i++) { const m = add(blob(0.35 + r() * 0.25, 200 + i, 0.25, 1.4, 1.6, 0.5, 0.8, 1), 'vapor', lerp(-6.6, 6.6, i / 15) + (r() - 0.5) * 0.6, 0, -0.4 - r() * 0.8, {cast: false, recv: false, material: new THREE.MeshStandardMaterial({color: '#e4df9c', transparent: true, opacity: 0, depthWrite: false, roughness: 1})}); m.renderOrder = 8; vapBlobs.push(m); } }

  // ── плавающая крыша (группа, origin — низ понтона)
  const roof = new THREE.Group(); scene.add(roof);
  const RI = R - 0.1 - PW, RO = R - 0.1;
  { const prof = [new THREE.Vector2(RI, 0), new THREE.Vector2(RO, 0), new THREE.Vector2(RO, PH), new THREE.Vector2(RI, PH), new THREE.Vector2(RI, 0)];
    add(new THREE.LatheGeometry(prof, 48, Math.PI / 2, Math.PI), 'pont', 0, 0, 0, {parent: roof, mat: DS});
    // переборки понтона (радиальные стенки — «короба»)
    for (let i = 1; i < 12; i++) { const a = Math.PI * i / 12; const m = box(PW - 0.02, PH - 0.02, 0.025, 'deck', Math.cos(a) * (RI + PW / 2), PH / 2, -Math.sin(a) * (RI + PW / 2), {parent: roof, r: 0.004, cast: false}); m.rotation.y = a; }
    // срезы понтона: тёмная «пустота» внутри + рамка
    for (const s of [-1, 1]) { box(PW - 0.05, PH - 0.05, 0.02, 'rubber', s * (RI + PW / 2), PH / 2, -0.06, {parent: roof, r: 0.003, cast: false}); }
    halfDisc(RI + 0.01, 'deck', 0, 0.06, 0, 40, {parent: roof});
    box(2 * RI, 0.05, 0.04, 'tankCut', 0, 0.06, -0.02, {parent: roof, r: 0.005, cast: false});
    // рёбра деки
    for (let i = 1; i < 6; i++) box(0.04, 0.05, RI * Math.sin(Math.acos((i * 2.2 - 6.6) / RI)) - 0.1, 'rail', i * 2.2 - 6.6, 0.1, -(RI * Math.sin(Math.acos((i * 2.2 - 6.6) / RI))) / 2, {parent: roof, r: 0.005, cast: false});
    // затвор: резиновый валик по кругу
    add(new THREE.TorusGeometry(R - 0.05, 0.07, 6, 48, Math.PI).rotateX(-Math.PI / 2), 'rubber', 0, PH * 0.6, 0, {parent: roof, cast: false});
    // сток в центре
    cyl(0.32, 0.32, 0.06, 'rubber', 0, 0.1, -0.6, {parent: roof, seg: 16, cast: false});
    // ноги-опоры
    for (const [x, z] of [[-5.2, -0.5], [-2.4, -0.6], [2.2, -0.55], [5.0, -0.5], [-4, -3.5], [0, -3.6], [4, -3.5], [-2, -5.8], [2, -5.8], [-5.6, -4.8], [5.6, -4.8]])
      cyl(0.045, 0.045, LEG + 0.1, 'rail', x, -LEG / 2 + 0.05, z, {parent: roof, seg: 8, cast: false});
    // рельс катучей лестницы на деке
    box(0.06, 0.06, 4.2, 'rail', 1.6, 0.11, -4.4, {parent: roof, r: 0.01, cast: false});
    // световой люк и патрубки на деке
    for (const [x, z] of [[-4.6, -2], [3.4, -5], [-1.2, -4.6]]) cyl(0.18, 0.2, 0.18, 'pont', x, 0.15, z, {parent: roof, seg: 10});
  }
  const puddle = halfDisc(0.9, 'puddle', 0, 0, 0, 24, {mat: {side: THREE.DoubleSide}}); roof.add(puddle); puddle.position.set(0, 0.095, -0.05);
  // катучая лестница (шарнир у верха задней стенки, ось — x)
  const lad = new THREE.Group(); lad.position.set(1.6, H + 0.05, -R + 0.32); scene.add(lad); const LL = 4.6;
  for (const dx of [-0.14, 0.14]) box(0.04, 0.04, LL, 'rail', dx, 0, LL / 2, {parent: lad, r: 0.005, cast: false});
  for (let s = 0.25; s < LL; s += 0.28) box(0.28, 0.025, 0.06, 'rail', 0, 0.02, s, {parent: lad, r: 0.004, cast: false});
  box(0.7, 0.05, 0.7, 'rail', 1.6, H + 0.04, -R + 0.25, {r: 0.01, cast: false});

  // ── шланг стока (перестраивается по высоте крыши) + капли воды
  const hoseM = K.M('rubber');
  let hoseMesh = null, hoseCurve = null, hoseH = -1;
  const HX1 = Math.sqrt(R * R - 0.36) - 0.06, HY1 = FLOOR + 0.22;
  const mkHose = (top) => {
    const h = top - HY1;
    const pts = [[0, top, -0.6], [0, top - 0.25 * h, -0.6], [2.6, top - 0.42 * h, -0.6], [1.2, top - 0.62 * h, -0.6], [4.6, top - 0.8 * h, -0.6], [HX1 - 0.6, HY1 + 0.02, -0.6], [HX1, HY1, -0.6]].map((p) => new THREE.Vector3(...p));
    hoseCurve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.4);
    if (hoseMesh) { hoseMesh.geometry.dispose(); scene.remove(hoseMesh); }
    hoseMesh = new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 80, 0.06, 6), hoseM); hoseMesh.renderOrder = 2; scene.add(hoseMesh);
  };
  // выход стока сквозь стенку к задвижке и приямку
  pipe([[HX1 - 0.1, HY1, -0.6], [R + 0.9, HY1, -0.6]], 0.07, 'rail', {});
  cyl(0.13, 0.13, 0.14, 'foam', R + 0.6, HY1, -0.6, {seg: 10, rot: [0, 0, Math.PI / 2]});
  box(0.05, 0.3, 0.05, 'rail', R + 0.6, HY1 + 0.2, -0.6, {r: 0.005}); cyl(0.12, 0.12, 0.03, 'foam', R + 0.6, HY1 + 0.36, -0.6, {seg: 10});
  box(0.6, 0.12, 0.6, 'concrete', R + 1.15, 0.06, -0.6, {r: 0.02});
  const dGeo = new THREE.IcosahedronGeometry(0.075, 0), dMat = K.M('drop');
  const hoseDrops = []; for (let i = 0; i < 26; i++) hoseDrops.push(add(dGeo, 'drop', 0, 0, 0, {material: dMat, cast: false}));
  const outDrops = []; for (let i = 0; i < 6; i++) outDrops.push(add(dGeo, 'drop', 0, 0, 0, {material: dMat, cast: false}));
  // дождь: короткие штрихи над баком
  const rainG = new THREE.BoxGeometry(0.035, 0.42, 0.035), rainM = new THREE.MeshBasicMaterial({color: '#9fc6e8', transparent: true, opacity: 0.75, depthWrite: false, fog: false});
  const rainL = []; { const r = rnd(77); for (let i = 0; i < 70; i++) { const m = new THREE.Mesh(rainG, rainM); m.userData = {x: lerp(-7, 7, r()), z: lerp(-6.5, -0.3, r()), o: r(), sp: 0.8 + r() * 0.3}; m.renderOrder = 9; scene.add(m); rainL.push(m); } }

  // ── подающая труба на опорах → патрубок бака, бусины нефти
  const pIn = pipe([[-46, 0.85, NZ], [NX - 0.6, 0.85, NZ], [NX + 0.15, 0.85, NZ]], 0.18, 'metal', {});
  for (let x = -44; x < NX - 1; x += 3) { if (Math.abs(x - FX) < FR + 0.4 && false) continue; box(0.12, 0.7, 0.5, 'concrete', x, 0.35, NZ, {r: 0.02}); }
  cyl(0.26, 0.26, 0.2, 'rail', NX - 0.55, 0.85, NZ, {seg: 12, rot: [0, 0, Math.PI / 2]});
  box(0.1, 0.55, 0.1, 'rail', NX - 1.4, 1.2, NZ, {r: 0.01}); cyl(0.24, 0.24, 0.04, 'foam', NX - 1.4, 1.5, NZ, {seg: 12});
  const oilDropM = K.M('oil'), oGeo = new THREE.IcosahedronGeometry(0.12, 0);
  const inDrops = []; for (let i = 0; i < 50; i++) inDrops.push(add(oGeo, 'oil', 0, 0, 0, {material: oilDropM, cast: false}));
  const inCurve = pIn.userData.curve;

  // ── обычный бак слева: стенка, конусная крыша, нефть, пары, дыхательный клапан
  half(FR + 0.15, 0.25, 'concrete', FX, 0.125, 0, 28, {open: false});
  halfDisc(FR, 'tankCut', FX, 0.26, 0, 28);
  half(FR, FH - 0.25, 'tankW', FX, (FH + 0.25) / 2, 0, 32);
  for (const s of [-1, 1]) box(0.08, FH - 0.25, 0.06, 'tankCut', FX + s * (FR - 0.03), (FH + 0.25) / 2, -0.03, {r: 0.005, cast: false});
  add(new THREE.ConeGeometry(FR + 0.12, 0.6, 32, 1, true, Math.PI / 2, Math.PI), 'tankW', FX, FH + 0.3, 0, {mat: DS});
  { const sh = new THREE.Shape(); sh.moveTo(-FR - 0.12, 0); sh.lineTo(FR + 0.12, 0); sh.lineTo(0, 0.6); sh.closePath(); const g = new THREE.ShapeGeometry(sh); const m = add(g, 'tankCut', FX, FH, -0.005, {cast: false}); m.visible = false; }
  box(2 * FR + 0.2, 0.06, 0.05, 'tankCut', FX, FH + 0.01, -0.02, {r: 0.005, cast: false});
  for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12; box(0.03, 0.26, 0.03, 'rail', FX + Math.cos(a) * (FR + 0.02), FH + 0.15 + 0.6 * (1 - (FR + 0.02) / (FR + 0.12)), -Math.sin(a) * (FR + 0.02), {r: 0.004, cast: false}); }
  for (let i = 1; i < 5; i++) halfRing(FR + 0.012, 0.012, 'tankCut', FX, 0.25 + i * (FH - 0.25) / 5, 0);
  // клапан на вершине
  cyl(0.12, 0.12, 0.3, 'rail', FX, FH + 0.72, -0.3, {seg: 10}); box(0.42, 0.18, 0.3, 'foam', FX, FH + 0.92, -0.3, {r: 0.04});
  // спиральная лестница (ступени по задней половине)
  for (let i = 0; i < 18; i++) { const a = 0.15 + i * 0.16, y = 0.35 + i * (FH - 0.4) / 18; box(0.36, 0.04, 0.2, 'rail', FX + Math.cos(a) * (FR + 0.2), y, -Math.sin(a) * (FR + 0.2), {r: 0.004, cast: false, rot: [0, Math.PI / 2 - a, 0]}); }
  const fOilBody = new THREE.Mesh(new THREE.CylinderGeometry(FR - 0.04, FR - 0.04, 1, 28, 1, true, Math.PI / 2, Math.PI), oilM); fOilBody.renderOrder = 5; scene.add(fOilBody);
  const fOilFront = new THREE.Mesh(new THREE.PlaneGeometry(2 * (FR - 0.04), 1), oilM); fOilFront.position.set(FX, 0, 0.025); fOilFront.renderOrder = 5; scene.add(fOilFront); fOilBody.position.x = FX;
  const fTop = new THREE.Mesh(oTopG.clone().scale(FR / R, 1, FR / R), oTop.material); fTop.position.x = FX; fTop.renderOrder = 6; scene.add(fTop);
  const fvM = new THREE.MeshStandardMaterial({color: '#d9d58f', transparent: true, opacity: 0, roughness: 1, depthWrite: false, side: THREE.DoubleSide});
  const fvBody = new THREE.Mesh(new THREE.CylinderGeometry(FR - 0.06, FR - 0.06, 1, 28, 1, true, Math.PI / 2, Math.PI), fvM); fvBody.position.x = FX; fvBody.renderOrder = 7; scene.add(fvBody);
  const fvFront = new THREE.Mesh(new THREE.PlaneGeometry(2 * (FR - 0.06), 1), fvM); fvFront.position.set(FX, 0, 0.03); fvFront.renderOrder = 7; scene.add(fvFront);
  const fBlobs = []; { const r = rnd(41); for (let i = 0; i < 9; i++) { const m = add(blob(0.3 + r() * 0.2, 300 + i, 0.25, 1.4, 1.5, 0.7, 0.8, 1), 'vapor', FX + lerp(-2.5, 2.5, i / 8), 0, -0.4 - r() * 0.8, {cast: false, recv: false, material: new THREE.MeshStandardMaterial({color: '#e4df9c', transparent: true, opacity: 0, depthWrite: false, roughness: 1})}); m.renderOrder = 8; fBlobs.push(m); } }
  // выдох: комья пара из клапана
  const puffs = []; for (let i = 0; i < 7; i++) { const m = add(blob(0.22, 400 + i, 0.2, 1.6), 'vapor', 0, 0, 0, {cast: false, recv: false, material: new THREE.MeshStandardMaterial({color: '#e8e3a6', transparent: true, opacity: 0.6, depthWrite: false, roughness: 1})}); m.renderOrder = 9; puffs.push(m); }

  // ── размерные линии
  const dimW = new THREE.Group(); dimW.position.set(0, H + 0.95, 0.3); scene.add(dimW);
  box(2 * R, 0.08, 0.08, 'lvl', 0, 0, 0, {parent: dimW, r: 0.02, cast: false});
  for (const s of [-1, 1]) box(0.08, 0.5, 0.08, 'lvl', s * R, 0, 0, {parent: dimW, r: 0.02, cast: false});
  const dimH = new THREE.Group(); dimH.position.set(R + 1.25, FLOOR, 0.3); scene.add(dimH);
  box(0.08, H - FLOOR, 0.08, 'lvl', 0, (H - FLOOR) / 2, 0, {parent: dimH, r: 0.02, cast: false});
  for (const y of [0, H - FLOOR]) box(0.5, 0.08, 0.08, 'lvl', 0, y, 0, {parent: dimH, r: 0.02, cast: false});

  // ── резервуарный парк сзади: белые баки с площадками, эстакада, насосная
  const bigTank = (x, z, r, h) => {
    cyl(r + 0.2, r + 0.2, 0.25, 'concrete', x, 0.12, z, {seg: 28});
    cyl(r, r, h, 'tankW', x, 0.25 + h / 2, z, {seg: 32});
    for (let i = 1; i < 5; i++) cyl(r + 0.015, r + 0.015, 0.02, 'tankCut', x, 0.25 + i * h / 5, z, {seg: 32, cast: false});
    cyl(r + 0.3, r + 0.3, 0.05, 'rail', x, h - 0.2, z, {seg: 32, cast: false});
    for (const a of [0.6, 2.1]) box(0.28, 0.32, 0.28, 'foam', x + Math.cos(a) * (r + 0.15), h, z + Math.sin(a) * (r + 0.15), {r: 0.03});
    for (let i = 0; i < 16; i++) { const a = 2.6 + i * 0.13, y = 0.4 + i * (h - 0.3) / 16; box(0.34, 0.04, 0.2, 'rail', x + Math.cos(a) * (r + 0.2), y, z + Math.sin(a) * (r + 0.2), {r: 0.004, cast: false, rot: [0, -a + Math.PI / 2, 0]}); }
    // свой вал вокруг
    add(new THREE.TorusGeometry(r + 2.6, 0.45, 4, 40).rotateX(-Math.PI / 2), 'grass', x, 0.0, z, {cast: false}); };
  for (const [x, z, r, h] of [[-22, -27, 5, 4.2], [-6, -31, 6, 4.6], [10, -28, 5.4, 4.2], [25, -24, 4.4, 3.8], [36, -36, 5.6, 4.4], [-37, -35, 5.2, 4.2]]) bigTank(x, z, r, h);
  // эстакада труб вдоль z = −16
  for (let x = -44; x <= 44; x += 4) { box(0.14, 1.6, 0.14, 'concrete', x, 0.8, -16.4, {r: 0.02}); box(0.14, 1.6, 0.14, 'concrete', x, 0.8, -15.2, {r: 0.02}); box(0.2, 0.14, 1.6, 'concrete', x, 1.62, -15.8, {r: 0.02}); }
  for (const [z, r, c] of [[-16.3, 0.16, 'metal'], [-15.9, 0.12, 'foam'], [-15.5, 0.16, 'metal'], [-15.15, 0.1, 'pumpB']]) pipe([[-46, 1.69 + r, z], [46, 1.69 + r, z]], r, c, {});
  // насосная
  house(K, 18, -14, -9.5, {w: 4.4, wall: 'wall'});
  box(1.2, 0.8, 0.8, 'pumpB', 15, 0.42, -8.6, {r: 0.06});
  // ели, деревья, облака
  for (const [x, z, s] of [[-30, -12, 1.5], [-33, -18, 1.8], [-26, -20, 1.6], [30, -12, 1.6], [34, -18, 1.9], [44, -14, 1.7], [-46, -10, 1.8], [-12, -20, 1.4], [3, -20, 1.5], [18, -20, 1.6]]) fir(x, S(x, z) - 0.05, z, s, false);
  tree(-27, S(-27, -6) - 0.05, -6, 2.4, 1.0, 31); tree(27, S(27, -6) - 0.05, -6, 2.2, 1.0, 41); tree(-40, S(-40, -4) - 0.05, -4, 2.6, 1.1, 51);
  const clouds = [cloud(sky, -12, 30, -40, 2.4, 51), cloud(sky, 10, 34, -50, 2.8, 52), cloud(sky, 26, 38, -46, 2.0, 53), cloud(sky, -26, 26, -44, 2.2, 54)];

  const animate = (q) => {
    const t = q.t ?? 0, L = Math.max(FLOOR + 0.03, q.L ?? 3);
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.25 + 0.06 * i); });
    // нефть
    const hO = L - FLOOR; oBody.scale.y = hO; oBody.position.y = FLOOR + hO / 2; oFront.scale.y = hO; oFront.position.y = FLOOR + hO / 2; oTop.position.y = L;
    // крыша: плавает (осадка 0.12) или сидит на ногах
    const gy = Math.max(L - 0.12, FLOOR + LEG - 0.05 + 0.02); roof.position.y = gy;
    const gap = gy - (L - 0.12), va = (q.vap ?? 0) * sm(gap / 0.25);
    vapM.opacity = 0.6 * va; const vh = Math.max(0.01, gap + 0.06); vBody.scale.y = vh; vBody.position.y = L + vh / 2; vFront.scale.y = vh; vFront.position.y = L + vh / 2;
    vBody.visible = vFront.visible = va > 0.01; oTop.visible = gap > 0.02;
    vapBlobs.forEach((m, i) => { m.position.y = L + Math.min(gap * 0.5, 0.3) + 0.04 * Math.sin(t * 0.8 + i); m.position.x += 0; m.material.opacity = 0.7 * va * sm(gap / 0.4); m.visible = va > 0.01; m.scale.set(1, Math.max(0.2, Math.min(1, gap / 0.5)), 1); });
    // лестница
    const top = gy + 0.12, ang = Math.asin(Math.min(0.999, Math.max(0, (H + 0.05 - top) / LL))); lad.rotation.x = ang;
    // шланг
    const hTop = gy + 0.08; if (Math.abs(hTop - hoseH) > 1e-4) { hoseH = hTop; mkHose(hTop); }
    const dr = q.drain ?? 0;
    hoseDrops.forEach((m, i) => { const u = ((t * 0.12 + i / 26) % 1 + 1) % 1, p = hoseCurve.getPointAt(u); m.position.set(p.x, p.y, p.z + 0.1); m.visible = dr > 0.02 && i / 26 < dr * 1.1; });
    outDrops.forEach((m, i) => { const u = ((t * 0.9 + i / 6) % 1 + 1) % 1; m.position.set(R + 0.95 + u * 0.25, HY1 - u * u * 0.18, -0.6); m.visible = dr > 0.2; });
    // дождь и лужа
    const rn = q.rain ?? 0; puddle.scale.setScalar(Math.max(0.01, rn)); puddle.visible = rn > 0.02;
    rainL.forEach((m, i) => { const u = m.userData; const yTop = gy + 6.5, yB = gy + 0.25; const k = ((t * u.sp * 0.55 + u.o) % 1 + 1) % 1; m.position.set(u.x, lerp(yTop, yB, k), u.z); m.visible = rn > 0.02 && i / rainL.length < rn * 1.05 && Math.hypot(u.x, u.z) < R - 0.3; });
    // ввод: бусины нефти
    const fl = q.fill ?? 0, dir = q.fdir ?? 1;
    inDrops.forEach((m, i) => { const u = ((dir * t * 0.05 + i / 50) % 1 + 1) % 1, p = inCurve.getPointAt(u); m.position.set(p.x, p.y, p.z + 0.24); m.visible = fl > 0.02 && i / 50 < fl * 1.1; });
    // обычный бак
    const FL = Math.max(0.3, q.FL ?? 2.4), fh = FL - 0.26;
    fOilBody.scale.y = fh; fOilBody.position.y = 0.26 + fh / 2; fOilFront.scale.y = fh; fOilFront.position.y = 0.26 + fh / 2; fTop.position.y = FL;
    const fv = q.fvap ?? 0, vh2 = FH - FL - 0.04; fvM.opacity = 0.4 * fv; fvBody.scale.y = vh2; fvBody.position.y = FL + vh2 / 2; fvFront.scale.y = vh2; fvFront.position.y = FL + vh2 / 2; fvBody.visible = fvFront.visible = fv > 0.01;
    fBlobs.forEach((m, i) => { m.position.y = FL + 0.35 + 0.25 * ((i * 0.37) % 1) * Math.max(0, vh2 - 0.7) + 0.05 * Math.sin(t + i); m.material.opacity = 0.55 * fv; m.visible = fv > 0.01 && m.position.y < FH - 0.15; });
    const pf = q.puff ?? 0;
    puffs.forEach((m, i) => { const u = ((t * 0.32 + i / 7) % 1 + 1) % 1; m.position.set(FX + 0.25 + u * u * 1.4, FH + 1.05 + u * 1.9, -0.3); m.scale.setScalar((0.5 + u * 1.5) * Math.min(1, pf * 1.5)); m.material.opacity = 0.6 * (1 - u) * pf; m.visible = pf > 0.02; });
    // размерные линии
    const dm = sm(q.dim ?? 0); dimW.scale.x = Math.max(0.001, dm); dimW.visible = dm > 0.01; dimH.scale.y = Math.max(0.001, dm); dimH.visible = dm > 0.01;
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
