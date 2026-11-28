// @ts-nocheck
// Мир «Шар-маятник в небоскрёбе» (29.11, «Разберём!»): Тайбэй 101 (1 ед. = 4 м) в котловине среди зелёных гор.
// Башня: подиум, ствол, 8 расширяющихся кверху секций, блок 87–92 этажей с открытой передней стеной (разрез),
// внутри золотой шар из 41 диска на тросах, 8 поршней снизу, смотровая галерея. Корона и шпиль. Город, парк, горы.
// Структура как lift.ts. q: amp (раскачка башни 0..1), ball (шар качается против башни 0..1), wind (ветер),
// build (сколько дисков собрано 0..1), hlP/hlC (подсветка поршней/тросов), heat (поршни греются), ruler (рулетка 1 м).
import * as THREE from 'three';
import {makeKit, hills, rnd, sm, lerp, hash3, vnoise} from '../kit';

export const NEAR = 1.2;
export function S(x, z) { return 0; }
const P0 = 6, BY = 97.2, BR = 0.69, RF = 95, RC = 101.2, HW = 4.3, TP = 3.2; // подиум, центр шара, радиус, пол/потолок зала, полуширина
const swayS = (t) => Math.sin((2 * Math.PI * t) / TP);
export const T = {
  ball: [0, BY + 0.3, 0.5], cables: [0.55, 100, 0.4], piston: [0.9, 95.7, 0.9], room: [-2.8, 99.5, 0], top: [0, 124, 0], tower: [0, 60, 5.2],
  coin: [0, 24.5, 5.8], floor: [2.5, 95.2, 2.5], deck: [-3, 96.9, -2.8], city: [-40, 6, -30], base: [0, 6, 11], ruler: [0, BY - 1.25, 1.2],
};
export const CAMS = {
  hook: {pos: [2.5, 98.6, 19], look: [0, 97.6, 0], fov: 40},
  wide: {pos: [12, 66, 200], look: [0, 64, 0], fov: 40},
  low: {pos: [26, 6, 80], look: [0, 64, 0], fov: 40},
  mid: {pos: [8, 94, 62], look: [0, 92, 0], fov: 40},
  room: {pos: [2.2, 98.4, 12.5], look: [0, 97.6, 0], fov: 40},
  discs: {pos: [1.6, 97.8, 6.8], look: [0, 97.2, 0], fov: 40},
  pist: {pos: [2.2, 97.0, 6.6], look: [0, 95.9, 0], fov: 40},
  deck: {pos: [-0.7, 98.2, 9.5], look: [0, 97.3, -0.5], fov: 40},
  end: {pos: [-22, 70, 175], look: [0, 72, 0], fov: 40},
  cover: {pos: [3, 98.4, 15], look: [0, 97.5, 0], fov: 40},
};

export function build(scene, sky) {
  const K = makeKit(scene, {glassT: '#8dbbb0', glassT2: '#7eaca4', frameT: '#d9ddd6', concreteC: '#b9b3a8', wallIn: '#e9e2d4', floorIn: '#c9b79c', gold: '#d9a83a', gold2: '#cf9d34',
    steel: '#8f98a2', ropeC: '#5d636b', pistC: '#c24a3a', pistR: '#d8dde2', railC: '#3a3d44', grassP: '#8fbf5e', pave: '#c8c2b6', asphalt: '#66686e', hillG: '#6f9f72', hillB: '#9db8b4',
    bldA: '#e4ddd0', bldB: '#cfd6da', bldC: '#d9c7a8', bldD: '#b9a48e', roofT: '#a8564a', streak: '#eef2f4', ruleY: '#f2c230', benchC: '#8a5a38'});
  const {add, box, cyl, tree, cloud} = K;
  scene.fog.near = 170; scene.fog.far = 560;
  // земля: асфальт + парк у подножия
  { const g = new THREE.PlaneGeometry(600, 560); g.rotateX(-Math.PI / 2); g.translate(0, 0, -60); add(g, 'pave', 0, 0, 0, {cast: false}); }
  box(70, 0.1, 50, 'grassP', 0, 0.06, 10, {r: 0.02, cast: false});
  for (const z of [44, -40]) box(300, 0.12, 6, 'asphalt', 0, 0.08, z, {r: 0.02, cast: false});
  for (const x of [-45, 45]) box(6, 0.12, 300, 'asphalt', x, 0.1, -60, {r: 0.02, cast: false});
  { const r = rnd(5); for (let i = 0; i < 40; i++) { const x = lerp(-32, 32, r()), z = lerp(14, 34, r()); if (Math.abs(x) < 9 && z < 26) continue; tree(x, 0, z, 2.2 + r(), 0.8, 100 + i); } }
  for (const x of [-12, -6, 6, 12]) box(1.6, 0.35, 0.5, 'benchC', x, 0.3, 16, {r: 0.05});

  // подиум (торговый центр)
  box(34, P0, 24, 'bldB', 0, P0 / 2, -1, {r: 0.1}); box(34.4, 0.4, 24.4, 'frameT', 0, P0 + 0.1, -1, {r: 0.05});
  for (let i = 0; i < 9; i++) box(2.6, 2.2, 0.3, 'glassT', -13 + i * 3.25, 2, 11.05, {r: 0.03, cast: false, mat: {emissive: 1, win: 1, ei: 0.5}});

  // ── башня (качается вокруг верха подиума)
  const tw = new THREE.Group(); tw.position.set(0, P0, 0); scene.add(tw);
  const o = (extra = {}) => Object.assign({parent: tw, seg: 4, rot: [0, Math.PI / 4, 0]}, extra);
  const R2 = Math.SQRT2, Y = (y) => y - P0;
  const frus = (y0, y1, w0, w1, role) => cyl((w1 / 2) * R2, (w0 / 2) * R2, y1 - y0, role, 0, Y((y0 + y1) / 2), 0, o());
  frus(P0, 26, 14, 11, 'glassT');
  for (let s = 0; s < 8; s++) { const y0 = 26 + s * 8.5; frus(y0, y0 + 8.5, 9.2, 11.2, s % 2 ? 'glassT2' : 'glassT'); box(11.6, 0.35, 11.6, 'frameT', 0, Y(y0 + 8.5), 0, {parent: tw, r: 0.04}); }
  // золотые «монеты» на стволе (фасадный декор)
  for (const [x, z, ry] of [[0, 5.86, 0], [5.86, 0, Math.PI / 2], [-5.86, 0, Math.PI / 2]]) cyl(1.5, 1.5, 0.25, 'gold', x, Y(23.5), z, {parent: tw, seg: 16, rot: [Math.PI / 2, 0, ry]});
  // зал 87–92 этажей: пол, потолок, задняя и боковые стены, передняя открыта
  box(8.9, 0.6, 8.9, 'concreteC', 0, Y(RF - 0.3), 0, {parent: tw, r: 0.03});
  box(8.9, 0.6, 8.9, 'concreteC', 0, Y(RC + 0.3), 0, {parent: tw, r: 0.03});
  box(8.9, RC - RF, 0.4, 'concreteC', 0, Y((RF + RC) / 2), -HW + 0.2, {parent: tw, r: 0.02});
  for (const s of [-1, 1]) box(0.4, RC - RF, 8.6, 'concreteC', s * (HW - 0.2), Y((RF + RC) / 2), 0, {parent: tw, r: 0.02});
  // облицовка снаружи (стекло на 0.15 дальше) и светлые панели внутри (на 0.15 ближе)
  box(9.0, RC - RF + 1.2, 0.1, 'glassT', 0, Y((RF + RC) / 2), -HW - 0.15, {parent: tw, r: 0.01});
  for (const s of [-1, 1]) box(0.1, RC - RF + 1.2, 8.9, 'glassT', s * (HW + 0.15), Y((RF + RC) / 2), -0.1, {parent: tw, r: 0.01});
  box(7.9, RC - RF - 0.2, 0.06, 'wallIn', 0, Y((RF + RC) / 2), -HW + 0.55, {parent: tw, r: 0.005, cast: false});
  for (const s of [-1, 1]) box(0.06, RC - RF - 0.2, 7.6, 'wallIn', s * (HW - 0.55), Y((RF + RC) / 2), -0.15, {parent: tw, r: 0.005, cast: false});
  box(8.0, 0.06, 8.0, 'floorIn', 0, Y(RF + 0.05), 0, {parent: tw, r: 0.005, cast: false});
  // окна в задней стене (свет снаружи)
  for (let i = 0; i < 4; i++) box(1.3, 2.0, 0.05, 'glassT2', -2.7 + i * 1.8, Y(98.8), -HW + 0.6, {parent: tw, r: 0.005, cast: false, mat: {emissive: 1, win: 1, ei: 0.35}});
  // смотровая галерея у задней стены с перилами и скамейками
  box(7.9, 0.2, 1.3, 'floorIn', 0, Y(96.8), -3.1, {parent: tw, r: 0.02});
  box(7.9, 0.06, 0.06, 'railC', 0, Y(97.75), -2.45, {parent: tw, r: 0.01, cast: false});
  for (let i = 0; i < 9; i++) box(0.06, 0.95, 0.06, 'railC', -3.9 + i * 0.975, Y(97.3), -2.45, {parent: tw, r: 0.01, cast: false});
  for (const x of [-2.5, 2.5]) box(1.2, 0.25, 0.4, 'benchC', x, Y(97.05), -3.4, {parent: tw, r: 0.03});
  // опоры поршней на полу
  const PA = []; for (let k = 0; k < 8; k++) { const a = (k + 0.5) * Math.PI / 4, x = Math.cos(a) * 1.75, z = Math.sin(a) * 1.75; PA.push([x, z]); box(0.3, 0.5, 0.3, 'steel', x, Y(RF + 0.3), z, {parent: tw, r: 0.03}); }
  // анкеры тросов на потолке
  const CA = [[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]];
  for (const [x, z] of CA) box(0.4, 0.3, 0.4, 'steel', x, Y(RC - 0.15), z, {parent: tw, r: 0.03});
  // корона и шпиль
  frus(RC + 0.6, 108, 8.6, 6.4, 'glassT2'); box(6.8, 0.3, 6.8, 'frameT', 0, Y(108), 0, {parent: tw, r: 0.03});
  frus(108, 112, 6.0, 4.6, 'glassT'); cyl(1.2, 1.6, 3, 'frameT', 0, Y(113.5), 0, {parent: tw, seg: 8});
  cyl(0.35, 0.8, 13, 'steel', 0, Y(121.5), 0, {parent: tw, seg: 8});

  // шар: 41 диск (сборка снизу вверх), висит в своей группе
  const ballG = new THREE.Group(); tw.add(ballG);
  const discs = []; const dh = (2 * BR) / 41;
  for (let i = 0; i < 41; i++) { const yc = -BR + dh * (i + 0.5), r = Math.sqrt(Math.max(0.0025, BR * BR - yc * yc)); discs.push(cyl(r, r, dh * 1.02, i % 2 ? 'gold' : 'gold2', 0, yc, 0, {parent: ballG, seg: 16})); }
  const part = add(new THREE.SphereGeometry(BR, 20, 14), 'gold', 0, 0, 0, {parent: ballG}), cap = add(new THREE.CircleGeometry(0.1, 20), 'gold2', 0, 0, 0, {parent: ballG, cast: false});
  const sph = add(new THREE.SphereGeometry(BR, 20, 14), 'gold', 0, 0, 0, {parent: ballG}); // целый шар: без ступенек дисков (они рябили контуром)
  box(1.0, 0.12, 1.0, 'steel', 0, -BR - 0.08, 0, {parent: ballG, r: 0.03}); // нижняя рама
  box(0.9, 0.1, 0.9, 'steel', 0, BR + 0.04, 0, {parent: ballG, r: 0.03}); // верхняя рама
  // тросы и поршни — единичные цилиндры, тянем между точками
  const unit = new THREE.CylinderGeometry(1, 1, 1, 6); unit.translate(0, 0.5, 0);
  const link = (role, r) => { const m = new THREE.Mesh(unit, K.M(role)); m.scale.set(r, 1, r); m.castShadow = true; tw.add(m); return m; };
  const cab = CA.map(() => link('ropeC', 0.05));
  const pist = PA.map(() => ({b: link('pistC', 0.085), r: link('pistR', 0.045)}));
  const V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const span = (m, a, b) => { V.subVectors(b, a); const L = V.length(); m.position.copy(a); m.quaternion.setFromUnitVectors(UP, V.normalize()); m.scale.y = Math.max(0.001, L); };
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  // рулетка 1 м (0.25 ед.) под шаром
  const ruler = new THREE.Group(); tw.add(ruler); box(0.25, 0.06, 0.12, 'ruleY', 0.125, 0, 0, {parent: ruler, r: 0.01}); for (const x of [0, 0.25]) box(0.03, 0.22, 0.13, 'railC', x, 0, 0, {parent: ruler, r: 0.005});
  ruler.position.set(0, Y(BY - 1.15), 1.2);

  // ── город и горы
  const blk = (x, z, w, d, h, role, seed) => { box(w, h, d, role, x, h / 2, z, {r: 0.1}); box(w + 0.4, 0.4, d + 0.4, hash3(seed, 1, 2) > 0.6 ? 'roofT' : 'frameT', x, h + 0.1, z, {r: 0.06}); };
  { const r = rnd(31); let n = 0; for (let i = 0; i < 1500 && n < 120; i++) {
    const x = lerp(-230, 230, r()), z = lerp(70, -260, r()), w = 8 + r() * 10, d = 8 + r() * 10, h = 5 + r() * (Math.abs(x) > 60 || z < -80 ? 28 : 14);
    if (z > 25 && Math.abs(x) < 100) continue; if (Math.abs(x) < 40 + w / 2 && z > -30 - d / 2 && z < 40 + d / 2) continue; if (Math.abs(Math.abs(x) - 45) < 3 + w / 2 || Math.abs(z - 44) < 3 + d / 2 || Math.abs(z + 40) < 3 + d / 2) continue;
    blk(x, z, w, d, h, ['bldA', 'bldB', 'bldC', 'bldD'][n % 4], 40 + n); n++; } }
  hills(K, 'hillG', -230, -330, (x, z) => 4 + 55 * sm((-z - 230) / 70) * (0.55 + 0.45 * Math.sin(x * 0.012 + 1.3)) + 8 * vnoise(x * 0.02, 3, z * 0.02), 8);
  hills(K, 'hillB', -330, -400, (x, z) => 30 + 70 * (0.5 + 0.5 * Math.sin(x * 0.009 + 0.4)) + 10 * vnoise(x * 0.015, 5, z * 0.02), 10);
  const clouds = [cloud(sky, -60, 150, -220, 12, 51), cloud(sky, 50, 165, -240, 14, 52), cloud(sky, 110, 140, -200, 10, 53), cloud(sky, -130, 160, -260, 13, 54), cloud(sky, 10, 185, -280, 15, 55)];
  // ветер: светлые штрихи вокруг верха башни
  const r = rnd(77); const streaks = []; for (let i = 0; i < 26; i++) { const L = 2.5 + r() * 4, fr = i % 3 === 0, y = fr ? (r() > 0.5 ? lerp(72, 90, r()) : lerp(106, 118, r())) : lerp(70, 118, r()); const m = box(L, 0.14, 0.14, 'streak', 0, 0, 0, {r: 0.05, cast: false}); streaks.push({m, x0: r() * 80, y, z: fr ? lerp(8, 11, r()) : lerp(-26, -9, r()), v: 18 + r() * 10}); }

  const pM = K.M('pistC'), rM = K.M('ropeC'), base = {p: pM.color.clone(), r: rM.color.clone()};
  const Yc = new THREE.Color('#ffd23a'), Oc = new THREE.Color('#ff7a2a');
  const animate = (q) => {
    const t = q.t ?? 0, amp = q.amp ?? 0.3, bl = q.ball ?? 1, wind = q.wind ?? 0, nb = Math.round(41 * (q.build ?? 1));
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.6 + 0.2 * i) * (1 + 3 * wind); });
    const s = swayS(t);
    tw.rotation.z = -amp * 0.016 * s; // плюс = вправо
    const dx = -bl * amp * 0.55 * s, L = RC - BY, dy = L - Math.sqrt(L * L - dx * dx);
    ballG.position.set(dx, Y(BY + dy), 0);
    discs.forEach((m) => (m.visible = false)); sph.visible = nb >= 41;
    part.visible = cap.visible = nb > 0 && nb < 41;
    if (part.visible && part.userData.nb !== nb) { // шар растёт снизу: часть сферы + крышка-срез (ключ = nb, геометрия детерминирована)
      part.userData.nb = nb; const h = -BR + 2 * BR * nb / 41, th = Math.acos(Math.max(-1, Math.min(1, h / BR)));
      part.geometry.dispose(); part.geometry = new THREE.SphereGeometry(BR, 20, 14, 0, Math.PI * 2, th, Math.PI - th);
      cap.geometry.dispose(); cap.geometry = new THREE.CircleGeometry(Math.max(0.01, Math.sqrt(BR * BR - h * h)), 20); cap.geometry.rotateX(-Math.PI / 2); cap.position.y = h; }
    for (let i = 0; i < 4; i++) { const [x, z] = CA[i]; A.set(x, Y(RC - 0.3), z); B.set(dx + x * 0.45, Y(BY + dy + BR), z * 0.45); span(cab[i], A, B); }
    for (let i = 0; i < 8; i++) { const [x, z] = PA[i]; A.set(x, Y(RF + 0.45), z); B.set(dx + x * 0.27, Y(BY + dy - BR - 0.08), z * 0.27); C.lerpVectors(A, B, 0.55); span(pist[i].b, A, C); span(pist[i].r, C, B); }
    streaks.forEach((k) => { const x = ((k.x0 + t * k.v) % 80) - 40; k.m.position.set(x, k.y, k.z); k.m.visible = wind > 0.05; k.m.scale.set(Math.max(0.01, wind), 1, 1); });
    ruler.visible = (q.ruler ?? 0) > 0.5;
    pM.color.copy(base.p).lerp(Yc, sm(q.hlP ?? 0)).lerp(Oc, sm(q.heat ?? 0) * 0.8); rM.color.copy(base.r).lerp(Yc, sm(q.hlC ?? 0));
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
