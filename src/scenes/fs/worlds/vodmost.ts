// @ts-nocheck
// Мир «Магдебургский водный мост» (08.12, «ШТА?!»): судоходный акведук 918 м над Эльбой, парадокс Архимеда.
// 1 ед. = 2 м. Река Эльба течёт по z (x -18..+18, зеркало y = -1.2, дно y = -3.8), внизу под мостом идёт речной теплоход.
// Сверху вдоль x (z = 0, дно жёлоба y = 6.4, вода y = 8.55) — стальной водный мост на 5 бетонных опорах со скользящими
// подшипниками, ремонтными воротами-затворами (x = ±24), наглядной шкалой нагрузки на центральной опоре и разрезной стенкой (cut).
// q: t, bx (x баржи на мосту), cut (снятие передней стенки 0..1), disp (стрелки вытесненной воды 0..1),
//    press (столбики гидростатического давления 0..1), slide (ход скользящей опоры 0..1),
//    gates (закрытие ремонтных ворот 0..1), sink (затопление баржи на дно + рост красной шкалы 0..1)
import * as THREE from 'three';
import {makeKit, hills, house, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 1.5;

// Рельеф долины Эльбы: русло x ∈ [-18, 18] уходит до дна -3.8 (ниже зеркала -1.2), берега плавно поднимаются к дамбам канала
export function G(x, z) {
  const ax = Math.abs(x);
  if (ax < 14) return -3.8 + 0.18 * vnoise(x * 0.15, 1, z * 0.15);
  const bank = sm((ax - 14) / 7);
  const dam = sm((ax - 27) / 8) * Math.exp(-((z / 12) ** 2));
  const und = (0.45 * vnoise(x * 0.08, 2, z * 0.08) + 0.25 * Math.sin(x * 0.05 + z * 0.07)) * bank;
  return lerp(-3.8, 0.55, bank) + dam * 5.6 + und + 1.4 * sm((-z - 42) / 26) * bank;
}

export const T = {
  barge: [-2, 9.2, 0],
  lower: [-6.5, -0.3, 2.5],
  gauge: [0, 3.1, 2.6],
  bridge: [4, 7.8, 2.2],
  canal: [-26, 8.4, 0],
  elbe: [7, -1.0, 5.0],
  water: [5.5, 7.5, 3.8],
  disp: [-8.5, 7.6, 3.5],
  floor: [1.5, 6.6, 3.5],
  bearing: [-13, 5.65, 2.3],
  gate: [-24, 9.0, 1.8],
  sunk: [0, 7.2, 1.5],
};

// Все камеры явными числами для camcheck.py (поворот ≤ 0.52°/кадр, наезд ≤ 1.6%/кадр)
export const CAMS = {
  hook: {pos: [16, 13, 24], look: [-2, 6.2, 0], fov: 42},
  hook2: {pos: [11, 10.5, 22], look: [0, 5.2, 0], fov: 42},
  gauge: {pos: [8, 7.5, 19], look: [0, 4.2, 1.5], fov: 40},
  wide: {pos: [24, 18, 36], look: [0, 5.5, -2], fov: 46},
  canal: {pos: [12, 15, 30], look: [-6, 6.8, -2], fov: 44},
  cut: {pos: [4, 9.2, 19], look: [0, 7.4, 0], fov: 40},
  disp: {pos: [-2, 8.8, 17], look: [0, 7.5, 0], fov: 40},
  floor: {pos: [-5, 8.0, 14.5], look: [-1, 7.0, 0.5], fov: 38},
  gate: {pos: [-16, 10.5, 19], look: [-21, 6.8, 0], fov: 40},
  sink: {pos: [-4, 8.2, 18.5], look: [0, 5.8, 0.5], fov: 40},
  sink2: {pos: [3, 7.4, 15.5], look: [0, 5.6, 0.8], fov: 38},
  end: {pos: [18, 14.5, 29], look: [-2, 6.5, 0], fov: 44},
  cover: {pos: [14, 12.5, 23], look: [-1, 6.0, 0], fov: 42},
};

export function build(scene, sky) {
  const pal = {
    grass: '#88b95c',
    elbe: '#3a7ea8',
    canalW: '#4caee0',
    canalCut: '#65c4f0',
    steel: '#5b6c7d',
    steelD: '#414f5e',
    steelL: '#8a99a8',
    pier: '#c8c2b6',
    pierD: '#a69f92',
    hull: '#b84238',
    hullLow: '#7d2a24',
    deck: '#5c5854',
    cabin: '#f4efe4',
    gaugeBg: '#f6eed8',
    gaugeOk: '#4ea85e',
    gaugeBad: '#d6453a',
    pressY: '#f2c144',
    dispC: '#d9f4ff',
    foam: '#eef7fc',
    gateB: '#3e6282',
    tug: '#3c6e8f',
    buoyR: '#d84a3a',
    buoyG: '#4ea85e',
  };
  const K = makeKit(scene, pal);
  const {add, box, cyl, blob, tree, fir, cloud, smoke} = K;

  // ── 1. Долина Эльбы, река, берега, холмы (без пустых краёв в кадре)
  const X0 = -115, X1 = 115;
  {
    const xs = [], zs = [];
    for (let x = X0; x <= X1 + 1e-6; x += 2.0) xs.push(x);
    for (let z = 55; z >= -82 - 1e-6; z -= 2.2) zs.push(z);
    const P = [], C = [], I = [];
    const cG = new THREE.Color('#88b95c'), cG2 = new THREE.Color('#77a84f');
    const cS = new THREE.Color('#d8c494'), cB = new THREE.Color('#5a6766'), cc = new THREE.Color();
    for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) {
      const x = xs[i], z = zs[j];
      const y = G(x, z) + (hash3(i, j, 7) - 0.5) * 0.14;
      P.push(x, y, z);
      if (y < -1.5) cc.copy(cB);
      else if (y < 0.15) cc.copy(cS);
      else cc.copy(cG).lerp(cG2, hash3(i, j, 3) * 0.65);
      C.push(cc.r, cc.g, cc.b);
    }
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
      const a = j * xs.length + i, b = a + 1, c = a + xs.length, d = c + 1;
      I.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setIndex(I);
    const ng = g.toNonIndexed();
    ng.computeVertexNormals();
    const m = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1}));
    m.receiveShadow = true;
    scene.add(m);
  }
  // Дальние холмы опущены ниже уровня земли (-6), перекрывают край земли (урок dyuny)
  hills(K, 'hillMid', -74, -125, (x, z) => -6 + 11 * sm((-z - 74) / 28) * (0.55 + 0.45 * Math.sin(x * 0.045 + 1.1)) + 1.1 * vnoise(x * 0.1, 0, z * 0.1), 4);
  hills(K, 'hillFar', -118, -210, (x, z) => -6 + 24 * sm((-z - 118) / 55) * (0.5 + 0.5 * Math.sin(x * 0.03 + 2.4)) + 2.0 * vnoise(x * 0.06, 2, z * 0.06), 6);

  // Зеркало реки Эльбы (y = -1.2, дно на -3.8 -> зазор 2.6 ед., ноль мерцания)
  {
    const g = new THREE.PlaneGeometry(42, 160, 14, 36);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, (hash3(i, 1, 2) - 0.5) * 0.07);
    g.computeVertexNormals();
    add(g, 'elbe', 0, -1.2, -25, {cast: false, ro: 3, mat: {water: true, opacity: 0.88, rough: 0.35}});
  }

  // Облака в небе (уплывают по t)
  const clouds = [
    cloud(sky, -55, 28, -110, 4.2, 11),
    cloud(sky, -5, 33, -130, 5.0, 17),
    cloud(sky, 45, 27, -105, 4.0, 23),
    cloud(sky, 95, 31, -135, 4.6, 29),
  ];

  // Домик смотрителя на левом берегу, деревья, ели и буи на Эльбе
  const hPos = house(K, -33, -24, -18, {w: 5.0});
  const houseSmoke = smoke(hPos.chimney[0], hPos.chimney[1] + 0.2, hPos.chimney[2], 5, 0.55);
  {
    const r = rnd(42);
    for (let i = 0; i < 68; i++) {
      const side = r() < 0.5 ? -1 : 1;
      const x = side * (22 + r() * 58);
      const z = lerp(-64, 34, r());
      if (Math.abs(z) < 11.5) continue;
      if (side < 0 && Math.abs(x + 33) < 6 && z > -28 && z < -14) continue;
      const y0 = G(x, z) - 0.08;
      if (r() < 0.45) fir(x, y0, z, 0.9 + r() * 0.85, false);
      else tree(x, y0, z, 1.3 + r() * 1.1, 0.75 + r() * 0.5, 100 + i);
    }
    for (const [bx, bz, role] of [[-12, 12, 'buoyR'], [12, 12, 'buoyG'], [-12, -16, 'buoyR'], [12, -16, 'buoyG']]) {
      cyl(0.28, 0.36, 0.7, role, bx, -1.0, bz, {seg: 7});
      cyl(0.08, 0.14, 0.55, 'white', bx, -0.42, bz, {seg: 6});
    }
  }

  // ── 2. Магдебургский водный мост: 5 бетонных опор с ледорезами + скользящие подшипники
  const PIER_X = [-26, -13, 0, 13, 26];
  const bearings = [];
  for (const px of PIER_X) {
    box(2.5, 9.6, 5.2, 'pier', px, 0.6, 0, {r: 0.14});
    for (const sz of [-1, 1]) {
      const nose = cyl(0.95, 1.25, 9.4, 'pierD', px, 0.5, sz * 2.5, {seg: 6});
      nose.scale.set(1.0, 1.0, 0.85);
    }
    box(3.4, 0.65, 8.8, 'pierD', px, 5.15, 0, {r: 0.08});
    for (const bz of [-2.8, 2.8]) {
      box(1.35, 0.18, 1.2, 'steelD', px, 5.56, bz, {r: 0.03});
      const roller = box(0.95, 0.24, 1.05, 'steelL', px, 5.78, bz, {r: 0.04});
      roller.userData.x0 = px;
      bearings.push(roller);
    }
  }

  // ── 3. Шкала нагрузки на центральной опоре (x = 0, z = +2.35..+2.72, чёткие зазоры)
  {
    const gx = 0, gy = 2.9, gz = 2.48;
    box(2.15, 3.6, 0.18, 'steelD', gx, gy, gz, {r: 0.04});
    box(1.82, 3.25, 0.08, 'gaugeBg', gx, gy, gz + 0.12, {r: 0.02, cast: false});
    box(1.72, 0.09, 0.08, 'dark', gx, 2.75, gz + 0.18, {r: 0.01, cast: false});
    for (let k = 0; k < 5; k++) {
      box(0.28, 0.06, 0.06, 'dark', gx - 0.65, 1.65 + k * 0.62, gz + 0.17, {cast: false});
      box(0.28, 0.06, 0.06, 'dark', gx + 0.65, 1.65 + k * 0.62, gz + 0.17, {cast: false});
    }
    // Постоянный зелёный столбик базовой массы воды (не шевелится при плавающей барже)
    box(0.76, 1.25, 0.14, 'gaugeOk', gx, 2.08, gz + 0.20, {r: 0.03, cast: false});
  }
  // Красный столбик перегрузки (растёт вверх от y = 2.76 ТОЛЬКО когда баржа тонет)
  const overloadBar = box(0.76, 1.55, 0.16, 'gaugeBad', 0, 2.76, 2.72, {r: 0.03, cast: false});
  overloadBar.geometry.translate(0, 0.775, 0);

  // ── 4. Стальной жёлоб водного моста (x = -62..+62, z = -4.2..+4.2)
  const TROUGH_LEN = 124;
  box(TROUGH_LEN, 0.50, 9.2, 'steelD', 0, 6.15, 0, {r: 0.05});
  box(TROUGH_LEN, 2.85, 0.46, 'steel', 0, 7.82, -4.25, {r: 0.04});
  box(TROUGH_LEN, 0.18, 1.1, 'steelL', 0, 9.05, -4.95, {r: 0.03});
  box(TROUGH_LEN, 0.10, 0.08, 'steelD', 0, 9.75, -5.42, {r: 0.02});

  for (const sx of [-1, 1]) {
    box(46.5, 2.85, 0.46, 'steel', sx * 38.75, 7.82, 4.25, {r: 0.04});
    box(46.5, 0.18, 1.1, 'steelL', sx * 38.75, 9.05, 4.95, {r: 0.03});
    box(46.5, 0.10, 0.08, 'steelD', sx * 38.75, 9.75, 5.42, {r: 0.02});
  }

  // Центральная съёмная стенка разреза (x = -15.5..+15.5, z = +4.25 — зазор с водой 0.25 ед.)
  const frontWall = new THREE.Group();
  scene.add(frontWall);
  box(31.0, 2.85, 0.44, 'steel', 0, 7.82, 4.25, {parent: frontWall, r: 0.04});
  box(31.0, 0.18, 1.1, 'steelL', 0, 9.05, 4.95, {parent: frontWall, r: 0.03});
  box(31.0, 0.10, 0.08, 'steelD', 0, 9.75, 5.42, {parent: frontWall, r: 0.02});
  for (let x = -14; x <= 14; x += 3.5) {
    box(0.28, 2.85, 0.26, 'steelD', x, 7.82, 4.58, {parent: frontWall, r: 0.02});
    box(0.10, 0.72, 0.08, 'steelD', x, 9.42, 5.42, {parent: frontWall, r: 0.01});
  }

  // Наружные рёбра жёсткости на боковых пролётах и фонари вдоль всего моста
  for (let x = -56; x <= 56; x += 3.5) {
    box(0.28, 2.85, 0.26, 'steelD', x, 7.82, -4.58, {r: 0.02});
    box(0.10, 0.72, 0.08, 'steelD', x, 9.42, -5.42, {r: 0.01});
    if (Math.abs(x) > 16) {
      box(0.28, 2.85, 0.26, 'steelD', x, 7.82, 4.58, {r: 0.02});
      box(0.10, 0.72, 0.08, 'steelD', x, 9.42, 5.42, {r: 0.01});
    }
  }
  for (let x = -39; x <= 39; x += 13) {
    cyl(0.06, 0.08, 2.2, 'steelD', x, 10.15, -5.1, {seg: 6});
    add(new THREE.SphereGeometry(0.22, 8, 6), 'lamp', x, 11.3, -5.1, {cast: false, mat: {emissive: true, win: true, ei: 0.9}});
    const pl = new THREE.PointLight('#ffd28a', 0, 14, 1.8);
    pl.position.set(x, 11.2, -4.8);
    pl.userData.base = 4;
    scene.add(pl);
    K.lamps.push(pl);
  }
  // Контрастная красная линейка уровня воды 4,25 м на задней стенке внутри жёлоба
  box(30.4, 0.12, 0.06, 'red', 0, 8.56, -3.96, {cast: false});
  for (const x of [-10, 0, 10]) {
    box(0.18, 2.05, 0.06, 'white', x, 7.52, -3.95, {cast: false});
  }

  // ── 5. Вода внутри жёлоба моста (дно y = 6.50, верх y = 8.55, передний срез z = +3.90)
  {
    const topGeo = new THREE.PlaneGeometry(122, 7.8, 48, 6);
    topGeo.rotateX(-Math.PI / 2);
    const tp = topGeo.attributes.position;
    for (let i = 0; i < tp.count; i++) tp.setY(i, (hash3(i, 3, 5) - 0.5) * 0.05);
    topGeo.computeVertexNormals();
    add(topGeo, 'canalW', 0, 8.55, 0, {cast: false, ro: 5, mat: {water: true, opacity: 0.78, rough: 0.25}});

    const cutWaterGeo = new THREE.PlaneGeometry(31.2, 2.05, 1, 1);
    add(cutWaterGeo, 'canalCut', 0, 7.525, 3.90, {cast: false, ro: 6, mat: {water: true, opacity: 0.58, smooth: true}});
  }

  // ── 6. Ремонтные ворота-затворы (порталы на x = ±24)
  const gateLeaves = [];
  for (const gx of [-24, 24]) {
    box(1.5, 5.4, 1.2, 'pierD', gx, 8.9, -4.6, {r: 0.06});
    box(1.5, 5.4, 1.2, 'pierD', gx, 8.9, 4.6, {r: 0.06});
    box(1.3, 0.9, 10.4, 'steelD', gx, 11.4, 0, {r: 0.06});
    const leaf = new THREE.Group();
    scene.add(leaf);
    box(0.45, 2.6, 7.9, 'gateB', gx, 0, 0, {parent: leaf, r: 0.04});
    for (const ry of [-0.8, 0, 0.8]) box(0.58, 0.14, 7.8, 'steelL', gx, ry, 0, {parent: leaf, r: 0.02});
    gateLeaves.push(leaf);
  }

  // ── 7. Главная грузовая баржа 2000 т (длина 13 ед., ширина 3.0 ед.)
  const barge = new THREE.Group();
  scene.add(barge);
  {
    const o = {parent: barge, r: 0.06};
    box(10.8, 0.85, 3.0, 'hullLow', 0, -0.52, 0, o);
    box(11.2, 0.72, 3.12, 'hull', 0, 0.22, 0, o);
    const bow = add(new THREE.CylinderGeometry(1.45, 1.15, 1.5, 4), 'hull', 6.1, -0.1, 0, {parent: barge, rot: [0, Math.PI / 4, 0]});
    bow.scale.set(0.95, 1, 1.05);
    const stern = add(new THREE.CylinderGeometry(1.45, 1.2, 1.45, 4), 'hull', -6.0, -0.1, 0, {parent: barge, rot: [0, Math.PI / 4, 0]});
    stern.scale.set(0.85, 1, 1.05);
    box(11.3, 0.14, 3.18, 'white', 0, 0.02, 0, {parent: barge, r: 0.02});
    box(10.4, 0.12, 2.8, 'deck', 0.2, 0.62, 0, {parent: barge, r: 0.02});
    const cRoles = ['jarA', 'shutter', 'roof', 'pipe', 'jarC', 'jarA'];
    for (let i = 0; i < 6; i++) {
      const cx = -2.2 + (i % 3) * 2.45;
      const cz = i < 3 ? -0.68 : 0.68;
      box(2.2, 1.05, 1.18, cRoles[i], cx, 1.20, cz, {parent: barge, r: 0.04});
    }
    box(2.1, 1.65, 2.3, 'cabin', -4.35, 1.45, 0, {parent: barge, r: 0.06});
    box(2.26, 0.16, 2.46, 'steelD', -4.35, 2.34, 0, {parent: barge, r: 0.03});
    box(1.5, 0.48, 2.38, 'glass', -4.2, 1.78, 0, {parent: barge, cast: false, mat: {emissive: true, win: true, ei: 1.0}});
    cyl(0.16, 0.20, 1.1, 'hull', -5.2, 2.45, 0, {parent: barge, seg: 8});
    cyl(0.05, 0.06, 1.15, 'steelL', -4.2, 2.95, 0, {parent: barge, seg: 6});
  }
  const bargeSmoke = smoke(-5.2, 10.6, 0, 5, 0.35);

  const wake = [];
  for (let i = 0; i < 10; i++) wake.push(add(blob(0.22, 70 + i, 0.25, 1.4, 1.3, 0.35, 1.0, 0), 'foam', 0, 8.6, 0, {cast: false, recv: false}));

  const bubbles = [];
  for (let i = 0; i < 18; i++) bubbles.push(add(blob(0.16 + 0.08 * hash3(i, 2, 1), 150 + i, 0.2, 1.3, 1, 1, 1, 0), 'dispC', 0, 7.0, 0, {cast: false, recv: false}));

  // ── 8. Нижний речной теплоход на Эльбе (идёт вдоль +z прямо ПОД мостом)
  const lowerBoat = new THREE.Group();
  scene.add(lowerBoat);
  {
    const o = {parent: lowerBoat, r: 0.05};
    box(2.2, 0.75, 7.6, 'tug', 0, 0.25, 0, o);
    box(1.7, 0.95, 2.2, 'cabin', 0, 1.05, -1.6, o);
    box(1.78, 0.36, 1.2, 'glass', 0, 1.18, -1.35, {parent: lowerBoat, cast: false, mat: {emissive: true, win: true, ei: 0.95}});
    box(1.6, 0.65, 3.2, 'jarA', 0, 0.92, 1.3, o);
    cyl(0.14, 0.16, 0.8, 'red', 0, 1.85, -2.0, {parent: lowerBoat, seg: 7});
  }

  // ── 9. Физика в разрезе: потоки вытесненной воды (disp), столбики давления (press), стрелки затопления (sinkArrows)
  const dispArrows = [];
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const g = new THREE.Group();
      scene.add(g);
      box(0.85, 0.24, 0.22, 'dispC', 0, 0, 0, {parent: g, cast: false, mat: {emissive: true, ei: 0.35}});
      add(new THREE.ConeGeometry(0.28, 0.52, 5), 'dispC', dir * 0.58, 0, 0, {parent: g, rot: [0, 0, -dir * Math.PI / 2], cast: false, mat: {emissive: true, ei: 0.35}});
      dispArrows.push({g, dir, i});
    }
  }

  const pressBars = [];
  for (let i = 0; i < 11; i++) {
    const px = -12.5 + i * 2.5;
    const g = new THREE.Group();
    g.position.set(px, 7.35, 3.25);
    scene.add(g);
    box(0.24, 0.75, 0.22, 'pressY', 0, 0, 0, {parent: g, cast: false, mat: {emissive: true, ei: 0.3}});
    add(new THREE.ConeGeometry(0.30, 0.48, 5), 'pressY', 0, -0.52, 0, {parent: g, rot: [Math.PI, 0, 0], cast: false, mat: {emissive: true, ei: 0.3}});
    pressBars.push(g);
  }

  const sinkArrows = [];
  for (const sx of [-3.6, -1.2, 1.2, 3.6]) {
    const g = new THREE.Group();
    g.position.set(sx, 7.25, 2.85);
    scene.add(g);
    box(0.32, 0.85, 0.26, 'gaugeBad', 0, 0.3, 0, {parent: g, cast: false, mat: {emissive: true, ei: 0.45}});
    add(new THREE.ConeGeometry(0.42, 0.62, 5), 'gaugeBad', 0, -0.28, 0, {parent: g, rot: [Math.PI, 0, 0], cast: false, mat: {emissive: true, ei: 0.45}});
    sinkArrows.push(g);
  }

  // ── 10. Анимация кадра (строго непрерывная по параметрам q из episode.json)
  const animate = (q) => {
    const t = q.t ?? 0;
    const bx = q.bx ?? 0;
    const cut = sm(q.cut ?? 0);
    const disp = sm(q.disp ?? 0);
    const press = sm(q.press ?? 0);
    const slide = sm(q.slide ?? 0);
    const gates = sm(q.gates ?? 0);
    const sink = sm(q.sink ?? 0);

    clouds.forEach((g, i) => {
      g.userData.x0 ??= g.position.x;
      g.position.x = g.userData.x0 + t * (0.28 + 0.05 * i);
    });
    houseSmoke(t, 1);

    const lz = -10 + ((t * 1.15) % 42);
    lowerBoat.position.set(-6.5, -1.16 + 0.04 * Math.sin(t * 2.2), lz);
    lowerBoat.rotation.z = 0.02 * Math.sin(t * 1.9);

    frontWall.position.y = cut * 9.5;
    frontWall.visible = cut < 0.96;

    const shift = Math.sin(t * 2.6) * 0.26 * slide;
    bearings.forEach((b) => { b.position.x = b.userData.x0 + shift; });

    const gateY = lerp(10.65, 7.72, gates);
    gateLeaves.forEach((lf) => { lf.position.y = gateY; });

    const bob = (1 - sink) * 0.05 * Math.sin(t * 2.1);
    const by = lerp(8.42, 7.42, sink) + bob;
    barge.position.set(bx, by, 0);
    barge.rotation.z = -0.09 * sink * Math.sin(Math.min(1, sink * 1.4) * Math.PI * 0.65);
    barge.rotation.x = 0.035 * sink;
    bargeSmoke(t, (1 - sink * 0.85) * sm((bx + 1.2) / 1.2));

    wake.forEach((w, i) => {
      const side = i % 2 === 0 ? 1 : -1;
      const u = ((t * 0.75 + i * 0.19) % 1);
      w.position.set(bx + 6.4 - u * 5.0, 8.60, side * (0.4 + u * 1.45));
      w.scale.setScalar(Math.max(0.001, (1 - sink) * (0.45 + 0.75 * (1 - u))));
      w.visible = sink < 0.5;
    });

    bubbles.forEach((b, i) => {
      const u = ((t * 0.85 + hash3(i, 4, 2)) % 1);
      const ox = (hash3(i, 1, 7) - 0.5) * 9.5;
      const oz = (hash3(i, 3, 9) - 0.5) * 2.2;
      b.position.set(bx + ox, 6.8 + u * 1.85, oz + 0.6);
      b.scale.setScalar(Math.max(0.001, sink * (0.5 + 0.6 * u)));
      b.visible = sink > 0.08;
    });

    dispArrows.forEach(({g, dir, i}) => {
      const u = ((t * 0.55 + i / 6) % 1);
      g.position.set(bx + dir * (4.8 + u * 10.0), 7.25 + 0.55 * (i % 2), 3.35);
      const s = disp * sm(u * 4) * sm((1 - u) * 4);
      g.scale.setScalar(Math.max(0.001, s));
      g.visible = disp > 0.02;
    });

    pressBars.forEach((g, i) => {
      const pulse = 0.92 + 0.08 * Math.sin(t * 3.0 + i * 0.4);
      g.scale.set(Math.max(0.001, press), Math.max(0.001, press * pulse), Math.max(0.001, press));
      g.visible = press > 0.02;
    });

    const sk = sm((sink - 0.35) / 0.55);
    sinkArrows.forEach((g, i) => {
      const bobA = Math.sin(t * 4.5 + i) * 0.08;
      g.position.y = 7.25 + bobA;
      g.scale.setScalar(Math.max(0.001, sk));
      g.visible = sk > 0.02;
    });

    overloadBar.scale.y = Math.max(0.001, sink);
    overloadBar.visible = sink > 0.02;
  };

  animate({t: 0, bx: -10, cut: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
