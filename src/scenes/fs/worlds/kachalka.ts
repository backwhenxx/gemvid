// @ts-nocheck
// Мир «Как устроена нефтяная качалка» (01.12): Пермский бассейн, Техас, закат. Срез z=0 проходит по оси скважины.
// Качалка стоит за срезом балансиром вдоль z, «голова» ровно над устьем (дуга головы с центром на опоре → трос всегда вертикален в z=0).
// Под землёй: слои (1 ед. = 1 м у поверхности, глубже сжато: 2 км ≈ 52 ед.), обсадная колонна, НКТ с нефтью, нить штанг с муфтами,
// внизу насос: цилиндр, полый поршень с верхним (нагнетательным) шариком, нижний (всасывающий) шарик. Штанги тянутся: внизу ход на 19 % меньше и с запаздыванием.
import * as THREE from 'three';
import {makeKit, cutFace, ground, hills, rnd, sm, lerp, vnoise} from '../kit';

export const NEAR = 0.5;
export const PER = 9.6;       // период качания, с (≈6 качаний в минуту)
const LAG = 0.4, LOSS = 0.19;  // запаздывание и потеря хода на насосе
export function S(x, z) { return 0.06 * Math.sin(x * 0.31 + z * 0.23) * sm((Math.hypot(x, z + 4) - 9) / 6) + 0.5 * vnoise(x * 0.05, 1, z * 0.05) * sm((-z - 14) / 10); }
const BOT = -64;
const B = [(x) => S(x, 0), (x) => Math.min(S(x, 0) - 0.45, -0.45), (x) => -3.2 - 0.25 * Math.sin(x * 0.4), (x) => -10 + 0.6 * Math.sin(x * 0.18 + 1),
  (x) => -19.5 + 0.8 * Math.sin(x * 0.12 + 2), (x) => -29 + 0.9 * Math.sin(x * 0.1), (x) => -39 + 0.8 * Math.sin(x * 0.13 + 1), (x) => -47.6 + 0.4 * Math.sin(x * 0.2 + 2),
  (x) => -55.5 + 0.5 * Math.sin(x * 0.15), () => BOT];
const LAYERS = ['grass', 'soil', 'redbed', 'sandstone', 'lime', 'salt', 'shale', 'oilsand', 'granite'];
// скважина
const CR = 0.45, TR = 0.24, BR = 0.3;        // обсадная, НКТ, цилиндр насоса
const BAR0 = -53.0, BAR1 = -49.6;             // цилиндр насоса
const SV = -52.75;                            // всасывающий клапан (седло)
const PL0 = -52.35;                           // низ поршня в нижней точке
// качалка (локально: опора z=-3.05, y=5)
const PZ = -3.05, PY = 5.0, RH = 3.05, LT = 2.6, CZ = -5.65, CY = 1.75, RC = 0.9;
const LP = Math.hypot(CZ - (PZ - LT), PY - CY);   // длина шатуна при горизонтальном балансире (кривошип вперёд)
function phiOf(th) {
  const pz = CZ + RC * Math.sin(th), py = CY + RC * Math.cos(th);
  let a = -0.8, b = 0.8;
  for (let i = 0; i < 28; i++) { const m = (a + b) / 2, tz = PZ - LT * Math.cos(m), ty = PY - LT * Math.sin(m); if (Math.hypot(tz - pz, ty - py) > LP) a = m; else b = m; }
  return (a + b) / 2;
}
// нижняя точка штока (минимум φ) — от неё отсчитываем фазу
let TH_LOW = 0, PH_LO = 1, PH_HI = -1;
for (let i = 0; i < 360; i++) { const th = (i / 360) * Math.PI * 2, p = phiOf(th); if (p < PH_LO) { PH_LO = p; TH_LOW = th; } if (p > PH_HI) PH_HI = p; }
const PH_MID = (PH_LO + PH_HI) / 2;
export const STROKE = RH * (PH_HI - PH_LO);   // ≈2,1 м
const ROD_BOT = PL0 + 1.07 + (1 - LOSS) * STROKE / 2; // нижняя муфта = верх поршня
const T_LOW = 27.95 - LAG;                     // поршень внизу ровно на «Шток вверх»
const thAt = (t) => TH_LOW + (2 * Math.PI * (t - T_LOW)) / PER;
const s0 = (t) => RH * (phiOf(thAt(t)) - PH_LO);     // ход штока от нижней точки (0..STROKE)

export const T = {
  oil: [-2.2, -50.8, 0.05], head: [0, 6.3, -0.6], beam: [0.25, 5.35, -2.2], rod: [0.08, 2.2, 0.05], motor: [0.45, 0.95, -7.3], cw: [0.55, 1.2, -5.65], crank: [0.65, 1.75, -5.65],
  well: [0.1, -6, 0.05], redbed: [2.6, -6.5, 0], lime: [3.5, -26, 0], salt: [3.5, -34, 0], shale: [3.5, -43, 0], sand: [3.0, -50.2, 0], barrel: [0.3, -50.0, 0.05],
  pump: [0.3, -50.4, 0.05], sv: [0.12, SV + 0.16, 0.12], tv: [0.12, -51.1, 0.12], plunger: [0.28, -51.0, 0.1], tank: [-10.5, 4.6, -8], top: [0.05, 1.3, 0.1],
  rulT: [0.78, -49.2, 0.1], rulB: [1.05, -50.5, 0.1],
};
export const CAMS = {
  hook: {pos: [9.5, 3.6, 7.5], look: [0, 3.4, -2.8], fov: 46},
  hook2: {pos: [10.5, 2.6, 10.5], look: [0, 2.0, -2.5], fov: 46},
  deep: {pos: [7, 1.6, 12.5], look: [0, -3.6, -0.5], fov: 46},
  motor: {pos: [5.2, 2.4, -3.2], look: [0, 1.4, -6.2], fov: 46},
  head: {pos: [6.8, 6.0, 4.8], look: [0, 4.4, -1.6], fov: 46},
  rods: {pos: [2.6, 0.9, 5.2], look: [0, -0.4, 0], fov: 44},
  rods2: {pos: [4, -5, 12], look: [0, -6, 0], fov: 44},
  layers: {pos: [8, -36, 34], look: [0, -37, 0], fov: 44},
  sand: {pos: [3.0, -49.4, 7.5], look: [0, -50.6, 0], fov: 44},
  pump: {pos: [1.6, -50.6, 5.2], look: [0, -51.2, 0], fov: 42},
  sv: {pos: [1.3, -51.6, 3.6], look: [0, -52.0, 0], fov: 42},
  tv: {pos: [1.3, -50.8, 3.8], look: [0, -51.1, 0], fov: 42},
  up: {pos: [1.6, -44.5, 5.4], look: [0, -45.0, 0], fov: 42},
  rul: {pos: [2.0, -50.4, 5.0], look: [0.3, -51.0, 0], fov: 42},
  wide: {pos: [10, -24, 78], look: [0, -25.5, -4], fov: 40},
  cw: {pos: [4.6, 2.2, -2.4], look: [0, 1.5, -5.6], fov: 46},
  cw2: {pos: [6.2, 2.9, -1.4], look: [0, 1.8, -5.2], fov: 46},
  field: {pos: [12, 6.5, 16], look: [0, 2.8, -10], fov: 44},
  final: {pos: [16, 9, 22], look: [0, 2.5, -12], fov: 44},
  cover: {pos: [7.4, 3.4, 5.6], look: [0, 3.4, -2.6], fov: 46},
};

// Одна качалка в локальных координатах группы. Возвращает set(th) — поворот кривошипа.
function pumpjack(K, parent, o = {}) {
  const {box, cyl, add, M} = K;
  const P = (x) => Object.assign({parent}, x);
  const strut = (a, b, w, role) => { const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), L = va.distanceTo(vb);
    const m = box(w, w, L, role, 0, 0, 0, P({r: 0.02})); m.position.copy(va).add(vb).multiplyScalar(0.5); m.lookAt(vb.clone().applyMatrix4(parent.matrixWorld)); return m; };
  // площадка и рама
  box(2.8, 0.25, 7.4, 'pad', 0, 0.125, -4.6, P({r: 0.03}));
  for (const x of [-0.8, 0.8]) box(0.2, 0.3, 7.0, 'pjD', x, 0.4, -4.6, P({r: 0.02}));
  for (const z of [-1.4, -4.0, -7.6]) box(1.8, 0.16, 0.2, 'pjD', 0, 0.5, z, P({r: 0.02}));
  // стойка-«самсон»
  const legs = [];
  for (const x of [-0.75, 0.75]) for (const z of [-4.25, -1.85]) legs.push(strut([x, 0.5, z], [x * 0.3, PY - 0.3, PZ], 0.2, 'pj'));
  box(0.9, 0.3, 0.5, 'pjD', 0, PY - 0.25, PZ, P({r: 0.03}));
  // редуктор, мотор, кожух ремня
  box(0.75, 1.5, 1.4, 'pj', 0, 0.55 + 0.75, CZ, P({r: 0.08}));
  cyl(0.12, 0.12, 1.5, 'metal', 0, CY, CZ, P({seg: 10, rot: [0, 0, Math.PI / 2]}));
  box(0.7, 0.62, 0.95, 'motor', 0.15, 0.86, -7.55, P({r: 0.08}));
  cyl(0.18, 0.18, 0.3, 'metal', 0.15, 0.86, -7.0, P({seg: 10, rot: [Math.PI / 2, 0, 0]}));
  // кривошипы с противовесами
  const crank = new THREE.Group(); crank.position.set(0, CY, CZ); parent.add(crank);
  for (const s of [-1, 1]) {
    box(0.12, 1.45, 0.42, 'pjD', s * 0.71, 0.45, 0, {parent: crank, r: 0.03});
    box(0.24, 0.62, 0.95, 'cw', s * 0.52, 0.6, 0, {parent: crank, r: 0.05});
    cyl(0.07, 0.07, 0.36, 'metal', s * 0.8, RC, 0, {parent: crank, seg: 8, rot: [0, 0, Math.PI / 2]});
  }
  cyl(0.2, 0.2, 1.3, 'metal', 0, 0, 0, {parent: crank, seg: 12, rot: [0, 0, Math.PI / 2]});
  // балансир с «головой»
  const beam = new THREE.Group(); beam.position.set(0, PY, PZ); parent.add(beam);
  box(0.42, 0.5, 2 * LT + 0.3, 'pj', 0, 0, 0, {parent: beam, r: 0.04});
  box(0.5, 0.12, 0.6, 'pjD', 0, -0.3, 0, {parent: beam, r: 0.02});
  { const sh = new THREE.Shape(); const a0 = -0.62, a1 = 0.62, r0 = RH - 0.62;
    sh.moveTo(r0 * Math.cos(a0), r0 * Math.sin(a0)); sh.absarc(0, 0, RH, a0, a1, false); sh.lineTo(r0 * Math.cos(a1), r0 * Math.sin(a1)); sh.absarc(0, 0, r0, a1, a0, true);
    const g = new THREE.ExtrudeGeometry(sh, {depth: 0.62, bevelEnabled: false, curveSegments: 14}); g.translate(0, 0, -0.31);
    const h = add(g, 'pj', 0, 0, 0, {parent: beam}); h.rotation.y = -Math.PI / 2;
    const g2 = new THREE.ExtrudeGeometry((() => { const s2 = new THREE.Shape(); s2.moveTo((RH - 0.04) * Math.cos(-0.6), (RH - 0.04) * Math.sin(-0.6)); s2.absarc(0, 0, RH + 0.04, -0.6, 0.6, false); s2.absarc(0, 0, RH - 0.04, 0.6, -0.6, true); return s2; })(), {depth: 0.3, bevelEnabled: false, curveSegments: 14});
    g2.translate(0, 0, -0.15); const h2 = add(g2, 'pjD', 0, 0, 0, {parent: beam}); h2.rotation.y = -Math.PI / 2; }
  // траверса на хвосте
  box(2.0, 0.22, 0.3, 'pjD', 0, -0.12, -LT, {parent: beam, r: 0.03});
  // шатуны (единичная длина, растягиваем)
  const pit = [-1, 1].map((s) => { const m = box(0.13, 0.13, 1, 'pjD', 0, 0, 0, P({r: 0.02})); m.userData.s = s; return m; });
  // трос, траверса подвески, полированный шток
  const cables = [-0.12, 0.12].map((x) => cyl(0.025, 0.025, 1, 'cable', x, 0, 0.0, P({seg: 5})));
  const carrier = box(0.55, 0.12, 0.2, 'pjD', 0, 0, 0, P({r: 0.02}));
  const prod = o.main ? cyl(0.045, 0.045, 3.3, 'chrome', 0, 0, 0, P({seg: 10})) : null;
  const tmp = new THREE.Vector3();
  const set = (th) => {
    const ph = phiOf(th);
    crank.rotation.x = th;
    beam.rotation.x = -ph;
    const tz = PZ - LT * Math.cos(ph), ty = PY - LT * Math.sin(ph);
    const pz = CZ + RC * Math.sin(th), py = CY + RC * Math.cos(th);
    pit.forEach((m) => { const x = m.userData.s * 0.9; m.position.set(x, (ty + py) / 2, (tz + pz) / 2); m.scale.z = LP; m.lookAt(tmp.set(x + parent.position.x * 0, ty, tz).applyMatrix4(parent.matrixWorld)); });
    const yc = 2.8 + RH * (ph - PH_MID);
    cables.forEach((m) => { m.position.set(m.position.x, (PY + yc) / 2, 0); m.scale.y = PY - yc; });
    carrier.position.set(0, yc, 0);
    if (prod) prod.position.set(0, yc - 1.55, 0);
    return yc;
  };
  return {set};
}

export function build(scene, sky) {
  const K = makeKit(scene, {grass: '#c9b46c', soil: '#8a5a3c', redbed: '#c2714a', sandstone: '#dcae74', lime: '#d6cfba', salt: '#e6d3cf', shale: '#7a7480', oilsand: '#6a5240', granite: '#9a8f88',
    pj: '#3f6ea8', pjD: '#2c4a72', cw: '#e2b236', motor: '#5d7a58', pad: '#b9b2a6', cable: '#2e3038', chrome: '#e8edf2', oil: '#5b3a1c', oilL: '#8a5a26', crude: '#2a1c12',
    tank: '#d9cdb4', tankD: '#8f8678', road: '#d2b98e', shrub: '#8b8a4e', mesa: '#c79a74', mesaFar: '#d8b8a0', hillMid: '#c8b07a', hillFar: '#d9c3a8',
    leaf: '#8a9a4a', leaf2: '#a2ad5c', casing: '#7c8496', tube: '#5c6470', red: '#c8483a', yellow: '#f2c230', rul: '#f2c230'});
  const {add, box, cyl, blob, tree, cloud, M} = K;
  const X0 = -60, X1 = 60, Z0 = -46;
  cutFace(K, LAYERS, (k, x) => B[k](x), X0, X1, [{x0: -CR, x1: CR, y0: BOT + 2, y1: 0.05}], 0, 0.25);
  ground(K, S, 'grass', X0, X1, Z0);
  hills(K, 'hillMid', -45.5, -90, (x, z) => S(x, -46) - 0.3 + 2.5 * sm((-z - 46) / 30) * (0.5 + 0.5 * Math.sin(x * 0.06 + 0.8)) + 0.6 * vnoise(x * 0.15, 0, z * 0.15), 3);
  hills(K, 'hillFar', -86, -170, (x, z) => 1.5 + 4 * sm((-z - 86) / 50) * (0.55 + 0.45 * Math.sin(x * 0.045 + 2.5)) + 1.0 * vnoise(x * 0.08, 3, z * 0.08), 5);
  // столовые горы (месы) на горизонте
  for (const [x, z, w, h, d] of [[-70, -150, 46, 11, 24], [-20, -175, 30, 8, 18], [55, -160, 50, 13, 26], [95, -140, 28, 9, 16]]) {
    add(new THREE.CylinderGeometry(w * 0.42, w * 0.55, h, 9, 1), 'mesaFar', x, h / 2 + 1, z, {cast: false, recv: false, rot: [0, x, 0]});
  }

  // ── камни и поры в срезе
  { const r = rnd(7);
    for (let i = 0; i < 140; i++) { const x = lerp(-30, 30, r()), y = lerp(-46.8, -3.6, r()), rr = 0.08 + r() * 0.16; if (Math.abs(x) < 1.0) continue;
      add(blob(rr, i, 0.25, 1.3, 1.3, 0.8, 0.5, 0), y < -39 ? 'granite' : y < -29.5 ? 'lime' : 'stone', x, y, 0, {cast: false, rot: [0, 0, r() * 3]}); }
    // нефтяной песчаник: тёмные капли в порах
    for (let i = 0; i < 220; i++) { const x = lerp(-30, 30, r()), y = lerp(-55, -48.2, r()), rr = 0.05 + r() * 0.07; if (Math.abs(x) < 0.7) continue; add(blob(rr, i + 900, 0.2, 1.4, 1, 1, 0.5, 0), 'crude', x, y, 0, {cast: false}); } }

  // ── скважина: обсадная (задняя половина), НКТ, цилиндр насоса
  const back = (role) => M(role, {side: THREE.BackSide});
  { const h = -0.05 - (BOT + 2); const w = new THREE.Mesh(new THREE.CylinderGeometry(CR, CR, h, 16, 1, true, Math.PI / 2, Math.PI), back('casing')); w.position.set(0, (BOT + 2) + h / 2, 0); scene.add(w);
    const f = new THREE.Mesh(new THREE.CircleGeometry(CR, 16, 0, Math.PI), M('crude')); f.rotation.x = -Math.PI / 2; f.position.set(0, BOT + 2.02, 0); scene.add(f); }
  { const y0 = BAR1, y1 = 0.6, h = y1 - y0; const w = new THREE.Mesh(new THREE.CylinderGeometry(TR, TR, h, 14, 1, true, Math.PI / 2, Math.PI), back('tube')); w.position.set(0, y0 + h / 2, -0.0); scene.add(w); }
  { const h = BAR1 - BAR0; const w = new THREE.Mesh(new THREE.CylinderGeometry(BR, BR, h, 16, 1, true, Math.PI / 2, Math.PI), back('metal')); w.position.set(0, BAR0 + h / 2, 0); scene.add(w);
    // торцы цилиндра в срезе
    for (const x of [-BR, BR]) box(0.05, h, 0.06, 'tube', x, BAR0 + h / 2, -0.02, {r: 0.01, cast: false});
    box(2 * BR + 0.05, 0.12, 0.3, 'tube', 0, BAR0 - 0.06, -0.12, {r: 0.02, cast: false});
    cyl(0.12, 0.16, 0.6, 'tube', 0, BAR0 - 0.4, -0.06, {seg: 10}); }
  // нефть внутри НКТ и цилиндра: плоскость в срезе + бегущие полосы
  const oilM = new THREE.MeshStandardMaterial({color: '#7a4a1e', roughness: 0.5, transparent: true, opacity: 0.88, depthWrite: false});
  { const g = new THREE.PlaneGeometry(2 * TR - 0.03, 0.6 - BAR1); const m = new THREE.Mesh(g, oilM); m.position.set(0, (0.6 + BAR1) / 2, -0.06); m.renderOrder = 5; scene.add(m);
    const g2 = new THREE.PlaneGeometry(2 * BR - 0.03, BAR1 - BAR0 - 0.05); const m2 = new THREE.Mesh(g2, oilM); m2.position.set(0, (BAR0 + BAR1) / 2, -0.06); m2.renderOrder = 5; scene.add(m2); }
  const bandM = new THREE.MeshBasicMaterial({color: '#d8963a', transparent: true, opacity: 0.75, depthWrite: false});
  const bands = []; for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * TR - 0.05, 0.22), bandM); m.renderOrder = 6; m.position.z = -0.04; scene.add(m); bands.push(m); }
  // нефть в межтрубье у забоя (выше насоса — уровень)
  { const g = new THREE.PlaneGeometry(CR - TR - 0.02, 7.5); for (const s of [-1, 1]) { const m = new THREE.Mesh(g, oilM); m.position.set(s * (TR + CR) / 2, BOT + 2 + 3.75 + 3.2, -0.08); m.renderOrder = 5; scene.add(m); } }

  // ── штанги с муфтами (сегменты по 2,5 ед.)
  const rodG = new THREE.CylinderGeometry(0.05, 0.05, 1, 10); rodG.translate(0, 0.5, 0);
  const NJ = 20, joints = [], segs = [];
  for (let i = 0; i <= NJ; i++) { const y = lerp(-0.4, ROD_BOT, i / NJ); joints.push({y0: y, m: cyl(0.085, 0.085, 0.2, 'metal', 0, y, 0, {seg: 10, cast: false})}); }
  for (let i = 0; i < NJ; i++) { const m = new THREE.Mesh(rodG, M('chrome')); scene.add(m); segs.push(m); }
  // насос: седло всасывающего клапана, шарики, поршень
  add(new THREE.TorusGeometry(0.17, 0.05, 6, 16), 'tube', 0, SV, 0, {rot: [Math.PI / 2, 0, 0], cast: false});
  for (const x of [-0.2, 0.2]) box(0.05, 0.42, 0.05, 'tube', x, SV + 0.21, 0, {r: 0.01, cast: false});
  const ballS = add(new THREE.SphereGeometry(0.14, 16, 12), 'red', 0, SV + 0.12, 0, {cast: false});
  const plunger = new THREE.Group(); scene.add(plunger);
  for (const x of [-(BR - 0.05), BR - 0.05]) box(0.08, 1.05, 0.3, 'chrome', x, 0.55, -0.12, {parent: plunger, r: 0.02});
  box(2 * BR - 0.08, 0.1, 0.3, 'chrome', 0, 1.07, -0.12, {parent: plunger, r: 0.02});
  add(new THREE.TorusGeometry(0.15, 0.05, 6, 16), 'chrome', 0, 0.06, 0, {parent: plunger, rot: [Math.PI / 2, 0, 0], cast: false});
  for (const x of [-0.17, 0.17]) box(0.05, 0.4, 0.05, 'chrome', x, 0.27, 0, {parent: plunger, r: 0.01, cast: false});
  const ballT = add(new THREE.SphereGeometry(0.13, 16, 12), 'red', 0, 0.17, 0, {parent: plunger, cast: false});
  // капли нефти: из пласта к скважине, через клапаны
  const dropM = new THREE.MeshStandardMaterial({color: '#3a2412', roughness: 0.35});
  const drops = []; { const r = rnd(21); for (let i = 0; i < 36; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), dropM); m.userData.p = [r() < 0.5 ? -1 : 1, lerp(-54.6, -52.6, r()), r(), lerp(2.5, 9, r())]; scene.add(m); drops.push(m); } }
  const flowS = [], flowT = []; for (let i = 0; i < 6; i++) { flowS.push(new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), dropM)); flowT.push(new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), dropM)); }
  [...flowS, ...flowT].forEach((m) => scene.add(m));
  // линейки хода: призрак (ход штока наверху) и сплошная (ход поршня)
  const rulM = new THREE.MeshBasicMaterial({color: '#f2c230', transparent: true, opacity: 0, depthWrite: false});
  const ghostM = new THREE.MeshBasicMaterial({color: '#fff3c8', transparent: true, opacity: 0, depthWrite: false});
  const rulA = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1, 0.02), ghostM); rulA.renderOrder = 8; scene.add(rulA);
  const rulB = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1, 0.02), rulM); rulB.renderOrder = 9; scene.add(rulB);
  const tickG = new THREE.BoxGeometry(0.32, 0.05, 0.02); const ticks = [0, 1, 2, 3].map((i) => { const m = new THREE.Mesh(tickG, i < 2 ? ghostM : rulM); m.renderOrder = 9; scene.add(m); return m; });

  // ── устье скважины
  cyl(0.38, 0.38, 0.4, 'tube', 0, 0.2, 0, {seg: 14});
  cyl(0.3, 0.3, 0.12, 'metal', 0, 0.46, 0, {seg: 14});
  cyl(0.16, 0.16, 0.55, 'tube', 0, 0.78, 0, {seg: 12});
  cyl(0.13, 0.13, 0.5, 'pjD', -0.45, 0.82, 0, {seg: 10, rot: [0, 0, Math.PI / 2]});
  add(new THREE.TorusGeometry(0.16, 0.035, 6, 14), 'red', -0.5, 1.07, 0, {rot: [Math.PI / 2, 0, 0]}); cyl(0.03, 0.03, 0.22, 'metal', -0.5, 0.95, 0, {seg: 6});
  cyl(0.11, 0.13, 0.36, 'metal', 0, 1.24, 0, {seg: 12});
  cyl(0.15, 0.15, 0.08, 'pjD', 0, 1.45, 0, {seg: 12});
  // выкидная линия к резервуарам
  K.pipe([[-0.7, 0.82, 0], [-1.4, 0.82, -0.4], [-1.6, 0.35, -1.5], [-5, 0.35, -4.5], [-8.5, 0.35, -6.5]], 0.1, 'pjD', {bend: 0.5});

  // ── главная качалка
  const pjMain = new THREE.Group(); scene.add(pjMain);
  const main = pumpjack(K, pjMain, {main: true});
  // другие качалки на промысле (свои фазы)
  const others = [];
  for (const [x, z, ry, sc, ph, per] of [[-16, -16, 0.9, 1, 1.3, 8.2], [17, -22, -0.6, 1, 3.1, 9.1], [-34, -36, 0.3, 1.1, 0.4, 7.4], [33, -40, 1.6, 1.1, 2.2, 10.2], [6, -44, 2.4, 1, 4.0, 8.8]]) {
    const g = new THREE.Group(); g.position.set(x, S(x, z), z); g.rotation.y = ry; g.scale.setScalar(sc); scene.add(g); g.updateMatrixWorld(true);
    const pj = pumpjack(K, g); others.push({g, pj, ph, per});
    cyl(0.3, 0.3, 1.4, 'tube', 0, 0.7, 0, {seg: 10, parent: g}); }
  // резервуары
  for (const [x, z] of [[-9.5, -8], [-12.8, -8.4], [-16.1, -8.8]]) { const y = S(x, z);
    cyl(1.45, 1.45, 4.6, 'tank', x, y + 2.35, z, {seg: 20}); cyl(1.5, 1.5, 0.14, 'tankD', x, y + 4.7, z, {seg: 20});
    add(new THREE.ConeGeometry(1.5, 0.35, 20), 'tank', x, y + 4.95, z); box(3.6, 0.1, 0.1, 'tankD', x, y + 2.0, z + 1.5, {r: 0.01}); }
  box(10.5, 0.3, 4.2, 'pad', -12.8, S(-12.8, -8.4) + 0.05, -8.4, {r: 0.04});
  // грунтовка, кусты, деревья
  { const g = new THREE.PlaneGeometry(140, 3.4); g.rotateX(-Math.PI / 2); const m = add(g, 'road', 0, 0, -13, {cast: false}); m.geometry.attributes.position.array.forEach((v, i, a) => { if (i % 3 === 1) a[i] = S(a[i - 1], -13 + a[i + 1]) + 0.13; }); m.geometry.computeVertexNormals(); }
  { const r = rnd(33); for (let i = 0; i < 90; i++) { const x = lerp(-58, 58, r()), z = lerp(-2, -44, r()); if (Math.abs(z + 13) < 2.5 || (Math.abs(x) < 3 && z > -10) || (x < -6 && x > -19 && z > -12)) continue;
    add(blob(0.3 + r() * 0.35, i + 40, 0.25, 1.4, 1.2, 0.7, 1.1), 'shrub', x, S(x, z) + 0.12, z, {cast: false}); } }
  for (const [x, z, h] of [[6, -6, 2.4], [-5, -3.5, 2.0], [9, -17, 2.6], [-22, -24, 2.8], [24, -12, 2.4], [-28, -8, 2.2], [14, -32, 2.6]]) tree(x, S(x, z) - 0.05, z, h, 0.75, Math.round(x * 13 + 7));
  const clouds = [cloud(sky, -10, 22, -40, 2.2, 61), cloud(sky, 18, 26, -52, 2.6, 62), cloud(sky, 34, 18, -36, 1.6, 63), cloud(sky, -32, 28, -58, 2.8, 64)];
  pjMain.updateMatrixWorld(true);

  const rodS = (y, t) => { const f = Math.min(1, Math.max(0, -y / -ROD_BOT)); return (1 - LOSS * f) * s0(t - LAG * f); };
  // q: t; oilIn 0..1 — капли из пласта; valves 0..1 — потоки через клапаны; rul 0..1 — линейки; bands 0..1
  const animate = (q) => {
    const t = q.t ?? 0, oi = q.oilIn ?? 0, va = q.valves ?? 0, ru = q.rul ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.12 + 0.04 * i); });
    const th = thAt(t);
    main.set(th);
    others.forEach(({pj, ph, per}) => pj.set(ph + (2 * Math.PI * t) / per));
    // штанги: смещение каждой муфты своё (тянутся и запаздывают)
    const top = s0(t) - STROKE / 2;
    joints.forEach((j, i) => { const s = rodS(j.y0, t) - (1 - LOSS * Math.min(1, -j.y0 / -ROD_BOT)) * STROKE / 2; j.y = j.y0 + s; j.m.position.y = j.y; });
    // полированный шток наверху продолжает верхний сегмент (2,8+…); первый сегмент от муфты 0 до низа штока
    for (let i = 0; i < NJ; i++) { const a = joints[i + 1].y, b = joints[i].y; segs[i].position.set(0, a, 0); segs[i].scale.y = b - a; }
    // поршень
    const sp = rodS(ROD_BOT, t), py = PL0 + sp;
    plunger.position.set(0, py, 0);
    // скорость поршня → клапаны
    const v = (rodS(ROD_BOT, t + 0.04) - rodS(ROD_BOT, t - 0.04)) / 0.08; // м/с
    const upK = sm(v / 0.25), dnK = sm(-v / 0.25);
    ballS.position.y = SV + 0.12 + 0.13 * upK;
    ballT.position.y = 0.17 + 0.13 * dnK;
    flowS.forEach((m, i) => { const u = ((t * 1.1 + i / flowS.length) % 1); m.visible = va > 0.02 && upK > 0.1; m.position.set(Math.sin(i * 2.4) * 0.12, SV - 0.25 + u * Math.max(0.3, py - SV + 0.1), 0.06); m.scale.setScalar(sm(va) * upK); });
    flowT.forEach((m, i) => { const u = ((t * 1.1 + i / flowT.length) % 1); m.visible = va > 0.02 && dnK > 0.1; m.position.set(Math.sin(i * 2.4) * 0.1, py - 0.05 + u * 1.0, 0.06); m.scale.setScalar(sm(va) * dnK); });
    // полосы в НКТ поднимаются ступеньками — на каждый ход поршня вверх
    const cyc = (thAt(t - LAG) - TH_LOW) / (2 * Math.PI), n = Math.floor(cyc), fr = cyc - n;
    const lift = (n + sm(Math.min(1, fr * 2))) * 1.4;
    bands.forEach((m, i) => { const y = BAR1 + 0.6 + (((i * 2.0 + lift) % 52) + 52) % 52; m.position.y = y; m.visible = y < 0.2; });
    // капли из пласта к скважине
    drops.forEach((m) => { const [s, y, ph, d] = m.userData.p; const u = ((ph + t * 0.18) % 1); m.visible = oi > 0.02 && u < 0.97; m.position.set(s * (CR + 0.1 + d * (1 - u)), y + 0.15 * Math.sin(u * 7 + ph * 9), 0.06); m.scale.setScalar(sm(oi) * (u < 0.9 ? 1 : (1 - u) * 10)); });
    // линейки
    const rx = 0.78;
    rulA.position.set(rx, PL0 + 0.55 + STROKE / 2, 0.08); rulA.scale.y = STROKE; ghostM.opacity = 0.55 * sm(ru);
    const sp1 = (1 - LOSS) * STROKE; rulB.position.set(rx + 0.24, PL0 + 0.55 + sp1 / 2, 0.08); rulB.scale.y = sp1; rulM.opacity = 0.95 * sm(ru);
    ticks[0].position.set(rx, PL0 + 0.55, 0.08); ticks[1].position.set(rx, PL0 + 0.55 + STROKE, 0.08); ticks[2].position.set(rx + 0.24, PL0 + 0.55, 0.09); ticks[3].position.set(rx + 0.24, PL0 + 0.55 + sp1, 0.09);
    rulA.visible = rulB.visible = ru > 0.01; ticks.forEach((m) => (m.visible = ru > 0.01));
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
