// @ts-nocheck
// Мир «Бадгир — ветролов Йезда» (16.12, «Энциклопедия!»), 1 ед. = 1 м. Дом с подвалом в разрезе (срез z=0) и башней-ветроловом.
// Ветер дует слева (−x). Шахта башни разделена перегородкой: левый канал (наветренный) гонит воздух вниз в подвал над бассейном,
// правый (подветренный) вытягивает воздух из зала вверх. В штиль оба канала тянут вверх (солнце греет башню).
// Справа двор с бассейном, сзади город с куполами и башнями, вдали сад Доулатабад с башней 33 м.
// Крышка lid (фасад дома и башни, полоса земли z 0.1..8) закрывает срез на хуке и опускается вниз.
// q: t, lid (0 закрыт → 1 убран), wind (полосы ветра 0..1), wf (поток при ветре 0..1), sf (поток в штиль 0..1),
//    heat (солнце греет башню 0..1), tin (градусник в подвале 0 = как снаружи → 1 = на 10° ниже), evap (пар над водой 0..1), meas (мерка 33 м 0..1)
import * as THREE from 'three';
import {makeKit, cutFace, hills, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 0.3;
export const SKYFOLLOW = true;
const G0 = 0.5; // уровень земли
export function S(x, z) {
  const far = sm((Math.hypot(x, z + 20) - 60) / 60);
  return G0 + far * (0.8 * vnoise(x * 0.05, 1, z * 0.05) + 0.25 * vnoise(x * 0.2, 2, z * 0.2));
}
// башня: x −8.6..−5.0, z −3.6..0 (срез), низ 0.5, верх 18; перегородка x −6.9..−6.7
const TX0 = -8.6, TX1 = -5.0, TZ0 = -3.6, TTOP = 18, ZC = -1.7;
const DX = 35, DZ = -40, DH = 33; // Доулатабад
const COL = {adobe: '#dcb487', adobeDark: '#b98c63', adobeCut: '#c99a6c', sand: '#e7c896', clay: '#cf9468', gravel: '#b7a58c', rockM: '#a67c62', tile: '#d9c3a0',
  rug: '#b8453a', rug2: '#e0a84a', cushion: '#3f7f8a', hillFar: '#d2b9a2', hillMid: '#c9a47e', dash: '#ffd84a', beam: '#7a5638', jar: '#c97a4a', cypress: '#3f7a52'};
export const T = {
  tower: [-6.8, TTOP + 0.6, ZC], slot: [TX0 - 0.1, 15.8, ZC], wind: [-16, 16, ZC], down: [-7.6, 9, -1.4], lee: [-6.05, 9.5, -1.4],
  pool: [1.5, -3.6, -2.2], tout: [8.4, 3.6, -0.4], tin: [5.8, -1.4, -0.4], hall: [-1, 2.6, -2], dowl: [DX, DH + G0 + 0.6, DZ], meas: [DX + 4.6, 17, DZ + 6.2],
  house: [-1, 6.5, -4], city: [-30, 4, -60], sun: [-6.8, 13, ZC],
};
export const ORBITS = {
  hook: {c: [-6.8, 11, -1.8], r: [34, 22], h: [9, 2], a: [-130, 0], fov: 42},
  mid: {c: [-6.8, 11, -1.8], r: [24, 24], h: [3, 6], a: [30, -40], fov: 42},
  fin: {c: [-6.8, 11, -1.8], r: [22, 34], h: [2, 9], a: [0, -130], fov: 42},
};
const oAt = (o, k) => { const a = o.a[k] * Math.PI / 180; return {pos: [o.c[0] + o.r[k] * Math.sin(a), o.c[1] + o.h[k], o.c[2] + o.r[k] * Math.cos(a)], look: [...o.c], fov: o.fov}; };
const oEnd = (o) => oAt(o, 1);
export const CAMS = {
  hookStart: oAt(ORBITS.hook, 0), hookEnd: oEnd(ORBITS.hook), midEnd: oEnd(ORBITS.mid),
  front: {pos: [-2.5, 7, 34], look: [-2.5, 6, -3], fov: 42},
  front2: {pos: [-3.5, 9, 24], look: [-4.5, 8, -2], fov: 42},
  tw: {pos: [4, 16, 22], look: [-6.8, 12.5, -2], fov: 42},
  city: {pos: [16, 26, 34], look: [0, 6, -40], fov: 44},
  therm: {pos: [7.2, 0.4, 13], look: [7.2, 0.1, -1], fov: 42},
  top: {pos: [-1.5, 17, 10], look: [-6.8, 15.6, -1.8], fov: 42},
  shaft: {pos: [-2, 8, 15], look: [-7, 6.5, -1.8], fov: 42},
  base: {pos: [0.5, -1.7, 11], look: [0, -2.5, -3], fov: 42},
  pool: {pos: [2.4, -2.3, 6.5], look: [1.3, -3.4, -3], fov: 42},
  hall: {pos: [0.5, 4, 14], look: [-4, 4.5, -2], fov: 42},
  lee: {pos: [-1, 13, 14], look: [-6, 12.5, -1.8], fov: 42},
  sunT: {pos: [8, 17, 21], look: [-6.8, 13, -2], fov: 42},
  chim: {pos: [-1.5, 10, 19], look: [-6.8, 9, -1.8], fov: 42},
  base2: {pos: [1, 0.5, 16], look: [-3, -1.8, -2.5], fov: 42},
  dowl: {pos: [56, 12, 6], look: [DX, 15, DZ], fov: 44},
  dowl2: {pos: [50, 10, -6], look: [DX, 17, DZ], fov: 44},
  aerial: {pos: [22, 72, 46], look: [0, 0, -42], fov: 46},
  wide: {pos: [-2.5, 9, 40], look: [-2.5, 6, -3], fov: 42},
  cover: {pos: [-3, 9, 27], look: [-4, 7.5, -2], fov: 42},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 150; scene.fog.far = 520; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -70; c.right = 70; c.top = 70; c.bottom = -70; c.far = 220; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, COL);
  const {add, box, cyl, blob, cloud} = K;
  const lid = new THREE.Group(); scene.add(lid);

  // ── земля: три куска вокруг дома (под домом — подвал) + перед срезом (за крышкой)
  const cS = new THREE.Color('#e3c28f'), cS2 = new THREE.Color('#d6ad7b');
  const tMat = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1});
  const terr = (X0, X1, Z0, Z1, step) => {
    const nx = Math.max(1, Math.round((X1 - X0) / step)), nz = Math.max(1, Math.round(Math.abs(Z1 - Z0) / step)), P = [], C = [], I = [], c = new THREE.Color();
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      let x = lerp(X0, X1, i / nx), z = lerp(Z0, Z1, j / nz);
      const edge = j === 0 || j === nz || i === 0 || i === nx;
      if (!edge) { x += (hash3(i + X0, j, 1) - 0.5) * 0.4; z += (hash3(i + X0, j, 2) - 0.5) * 0.4; }
      P.push(x, S(x, z) + (edge ? 0 : (hash3(i, j, 3) - 0.5) * 0.08), z);
      c.copy(cS).lerp(cS2, hash3(i + X0, j, 4) * 0.7); C.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, cc = a + nx + 1, d = cc + 1; if (Z1 < Z0) I.push(a, b, cc, b, d, cc); else I.push(a, cc, b, b, cc, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, tMat); m.receiveShadow = true; scene.add(m); return m;
  };
  terr(-130, 130, -9, -170, 1.6);
  terr(-130, -9, 0, -9, 1.0);
  terr(7, 130, 0, -9, 1.0);
  terr(-130, 130, 60, 130, 1.6);
  box(260, 1, 60, 'gravel', 0, -20.5, 30, {r: 0.05, cast: false}); // дно котлована перед срезом
  hills(K, 'hillMid', -168, -230, (x, z) => S(x, -168) + 10 * sm((-z - 168) / 40) * (0.55 + 0.45 * Math.sin(x * 0.05 + 0.8)) + 2 * vnoise(x * 0.1, 0, z * 0.1), 3);
  hills(K, 'hillFar', -228, -330, (x, z) => 20 + 45 * sm((-z - 228) / 80) * (0.5 + 0.5 * Math.sin(x * 0.03 + 2.5)) + 6 * vnoise(x * 0.05, 3, z * 0.05), 6);

  // ── срез земли z=0 с вырезом под подвал
  const LAY = ['sand', 'clay', 'rockM', 'gravel', 'clay'];
  const bnd = (k, x) => { const s = S(x, 0), w = 0.15 * Math.sin(x * 0.4 + k * 1.7); return [s, s - 1.2 + w, -3 + w, -6.5 + w, -10 + w, -60][k]; };
  cutFace(K, LAY, bnd, -130, 130, [{x0: -9, x1: 7, y0: -4.6, y1: 2}], 0, 0.5);
  { const r = rnd(4); for (let i = 0; i < 70; i++) { const x = lerp(-60, 60, r()), y = lerp(-1.6, -12, r()); if (x > -10 && x < 8 && y > -5.2) continue; add(blob(0.12 + r() * 0.22, i, 0.25, 1.3, 1.3, 0.8, 0.4), 'stone', x, y, 0.05, {cast: false}); } }

  // ── дом: стены, перекрытия, подвал
  const W = (x0, x1, y0, y1, z0, z1, role = 'adobe', o = {}) => box(x1 - x0, y1 - y0, z1 - z0, role, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Object.assign({r: 0.04}, o));
  W(-9, -8.6, -4.6, 6.3, -9, 0); W(6.6, 7, -4.6, 6.3, -9, 0); W(-8.6, 6.6, -4.6, 6.3, -9, -8.6);
  W(-8.6, 6.6, -4.6, -4.0, -8.6, 0, 'tile'); // пол подвала
  // перекрытие (пол зала) с проёмами под шахтой и над лестницей
  W(-8.6, -8.2, 0, 0.5, -8.6, 0, 'adobeDark'); W(-8.2, -5.4, 0, 0.5, -8.6, -3.2, 'adobeDark'); W(-5.4, 3.5, 0, 0.5, -8.6, 0, 'adobeDark'); W(3.5, 6.6, 0, 0.5, -3.0, 0, 'adobeDark');
  // крыша с вырезом под башню, парапет
  W(-5.0, 7, 5.8, 6.3, -9, 0, 'adobeDark'); W(-9, -5.0, 5.8, 6.3, -9, TZ0, 'adobeDark');
  W(-9, 7, 6.3, 6.9, -9, -8.7); W(6.7, 7, 6.3, 6.9, -9, 0); W(-9, -8.7, 6.3, 6.9, -9, TZ0);
  // купол на крыше
  add(new THREE.SphereGeometry(2.3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 'adobe', 2.5, 6.3, -5.2);
  cyl(2.35, 2.45, 0.5, 'adobeDark', 2.5, 6.5, -5.2, {seg: 16});
  // ниши-арки на задней стене зала и подвала, ковёр, подушки, кувшины
  for (const x of [-3.5, -0.5, 2.5]) { W(x - 0.9, x + 0.9, 1.0, 4.4, -8.6, -8.42, 'adobeDark'); add(new THREE.CylinderGeometry(0.9, 0.9, 0.18, 12, 1, false, 0, Math.PI), 'adobeDark', x, 4.4, -8.51, {rot: [Math.PI / 2, 0, Math.PI / 2], cast: false}); }
  for (const x of [-4.5, -1.5]) W(x - 0.7, x + 0.7, -3.6, -1.2, -8.6, -8.42, 'adobeDark');
  W(-3.2, 3.2, 0.5, 0.56, -7, -2, 'rug', {r: 0.01}); W(-2.6, 2.6, 0.56, 0.58, -6.4, -2.6, 'rug2', {r: 0.01});
  for (const [x, z] of [[-2.6, -7.6], [-0.6, -7.6], [1.4, -7.6]]) add(blob(0.42, x * 3, 0.12, 1.2, 1.4, 0.55, 1), 'cushion', x, 0.85, z);
  for (const [x, z, s] of [[-7.6, -7.8, 1], [-6.9, -7.9, 0.8], [5.6, 6.6, 0]]) if (s) { const y = -4 + 0.45 * s; add(new THREE.SphereGeometry(0.42 * s, 10, 8), 'jar', x, y, z); cyl(0.16 * s, 0.22 * s, 0.3 * s, 'jar', x, y + 0.45 * s, z, {seg: 10}); }
  // лестница из подвала в зал (у задней стены)
  for (let k = 0; k < 9; k++) W(3.7, 6.5, -4 + k * 0.5, -3.5 + k * 0.5, -8.6, -8.6 + 0.6 + (8 - k) * 0.6, 'adobeDark', {r: 0.02});
  // дверь во двор (накладка снаружи)
  W(7, 7.16, 0.5, 3.2, -6.2, -4.4, 'door', {r: 0.02});

  // ── бассейн в подвале
  W(-1.2, 4.2, -4.0, -3.4, -6.4, -6.0, 'stone'); W(-1.2, 4.2, -4.0, -3.4, -1.4, -1.0, 'stone'); W(-1.2, -0.8, -4.0, -3.4, -6.0, -1.4, 'stone'); W(3.8, 4.2, -4.0, -3.4, -6.0, -1.4, 'stone');
  const pool = add(new THREE.PlaneGeometry(4.6, 4.6), 'water', 1.5, -3.6, -3.7, {rot: [-Math.PI / 2, 0, 0], cast: false, mat: {water: true, opacity: 0.88, smooth: true}}); pool.renderOrder = 4;

  // ── башня (материал меняет цвет от жары)
  const towerM = new THREE.MeshStandardMaterial({color: COL.adobe, roughness: 1, flatShading: true});
  const TW = (x0, x1, y0, y1, z0, z1) => box(x1 - x0, y1 - y0, z1 - z0, 'adobe', (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, {r: 0.04, material: towerM});
  const SL0 = 14.2, SL1 = 17.2; // прорези
  // левая стена (наветренная) — с прорезями
  TW(TX0, TX0 + 0.4, 0.5, SL0, TZ0, 0); TW(TX0, TX0 + 0.4, SL1, TTOP, TZ0, 0);
  for (const [z0, z1] of [[TZ0, TZ0 + 0.5], [-1.95, -1.45], [-0.5, 0]]) TW(TX0, TX0 + 0.4, SL0, SL1, z0, z1);
  // правая стена (подветренная): внизу проём в зал
  TW(TX1 - 0.4, TX1, 2.8, SL0, TZ0, 0); TW(TX1 - 0.4, TX1, SL1, TTOP, TZ0, 0);
  for (const [z0, z1] of [[TZ0, TZ0 + 0.5], [-1.95, -1.45], [-0.5, 0]]) TW(TX1 - 0.4, TX1, SL0, SL1, z0, z1);
  // задняя стена с прорезями
  TW(TX0, TX1, 0.5, SL0, TZ0, TZ0 + 0.4); TW(TX0, TX1, SL1, TTOP, TZ0, TZ0 + 0.4);
  for (const x0 of [TX0, -7.05, TX1 - 0.4]) TW(x0, x0 + 0.4, SL0, SL1, TZ0, TZ0 + 0.4);
  // перегородка
  TW(-6.9, -6.7, -1.2, TTOP, TZ0 + 0.4, 0);
  // шапка, зубцы, деревянные балки
  TW(TX0 - 0.3, TX1 + 0.3, TTOP, TTOP + 0.5, TZ0 - 0.3, 0);
  for (let k = 0; k < 6; k++) TW(TX0 - 0.3 + k * 0.78, TX0 + 0.1 + k * 0.78, TTOP + 0.5, TTOP + 0.95, TZ0 - 0.25, TZ0 + 0.15);
  for (const y of [11.2, 13.4]) for (const z of [-3.1, -1.0]) cyl(0.07, 0.07, 4.6, 'beam', -6.8, y, z, {seg: 6, rot: [0, 0, Math.PI / 2]});

  // ── крышка: фасад дома и башни, фасад двора, полоса земли перед срезом
  const LW = (x0, x1, y0, y1, role = 'adobe', z0 = 0.02, z1 = 0.42) => box(x1 - x0, y1 - y0, z1 - z0, role, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, {r: 0.04, parent: lid});
  LW(-9, 7, G0, 6.3); LW(-9, 7, 6.3, 6.9);
  LW(TX0, TX1, 6.9, SL0); LW(TX0, TX1, SL1, TTOP + 0.5);
  for (const x0 of [TX0, -7.05, TX1 - 0.4]) LW(x0, x0 + 0.4, SL0, SL1);
  LW(-1.6, 0.4, G0, 3.4, 'door', 0.42, 0.56); LW(2.4, 3.6, 2.2, 4.2, 'glassDark', 0.42, 0.56); LW(-5.4, -4.2, 2.2, 4.2, 'glassDark', 0.42, 0.56); LW(4.6, 5.8, 2.2, 4.2, 'glassDark', 0.42, 0.56);
  LW(7, 24, G0, 3.8); LW(7, 24, 3.8, 4.1, 'adobeDark');
  box(260, G0 + 8, 59.9, 'sand', 0, (G0 - 8) / 2, 30.05, {parent: lid, r: 0.05, cast: false});

  // ── двор: плитка, бассейн, стены, деревья, кипарисы
  W(7, 24, G0 - 0.15, G0 + 0.12, -14, 0, 'tile', {r: 0.02, cast: false});
  W(7, 24, G0, 3.8, -14.2, -13.8); W(23.8, 24.2, G0, 3.8, -14.2, 0); W(7, 24, 3.8, 4.1, -14.2, -13.8, 'adobeDark');
  W(12, 19.4, G0, G0 + 0.55, -10.4, -10.0, 'stone'); W(12, 19.4, G0, G0 + 0.55, -4.4, -4.0, 'stone'); W(12, 12.4, G0, G0 + 0.55, -10, -4.4, 'stone'); W(19, 19.4, G0, G0 + 0.55, -10, -4.4, 'stone');
  const cPool = add(new THREE.PlaneGeometry(6.6, 5.6), 'water', 15.7, G0 + 0.42, -7.2, {rot: [-Math.PI / 2, 0, 0], cast: false, mat: {water: true, opacity: 0.9, smooth: true}}); cPool.renderOrder = 4;
  K.tree(9.2, G0 + 0.12, -12, 2.2, 0.9, 11); K.tree(21.6, G0 + 0.12, -12, 2.4, 1.0, 12);
  const cypress = (x, z, h, seed) => { cyl(0.12, 0.16, 0.8, 'trunk', x, S(x, z) + 0.35, z, {seg: 6}); add(blob(1, seed, 0.12, 1.3, 0.85, h / 2, 0.85), 'cypress', x, S(x, z) + 0.6 + h / 2, z); };
  cypress(22.6, -3, 5.5, 101); cypress(22.6, -9, 5.8, 102);

  // ── город: глиняные дома, купола, маленькие бадгиры
  const hut = (x, z, w, d, h, ry, o = {}) => { const g = new THREE.Group(); g.position.set(x, S(x, z) - 0.1, z); g.rotation.y = ry; scene.add(g);
    box(w, h, d, 'adobe', 0, h / 2, 0, {parent: g, r: 0.1}); box(w + 0.2, 0.3, d + 0.2, 'adobeDark', 0, h + 0.05, 0, {parent: g, r: 0.05});
    box(0.9, 1.7, 0.16, 'door', -w * 0.2, 0.85, d / 2 + 0.05, {parent: g, r: 0.03});
    if (o.dome) add(new THREE.SphereGeometry(Math.min(w, d) * 0.34, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), 'adobe', -w * 0.15, h + 0.2, 0, {parent: g});
    if (o.bg) { const bh = o.bg, bx = w * 0.28, bz = -d * 0.15; box(1.5, bh, 1.5, 'adobe', bx, h + bh / 2, bz, {parent: g, r: 0.06});
      for (const [dx, dz, ry2] of [[0, 0.76, 0], [0, -0.76, 0], [0.76, 0, 1], [-0.76, 0, 1]]) for (const s of [-0.35, 0.35]) { const m = box(0.22, 1.1, 0.14, 'glassDark', bx + dx + (ry2 ? 0 : s), h + bh - 0.8, bz + dz + (ry2 ? s : 0), {parent: g, r: 0.02}); if (ry2) m.rotation.y = Math.PI / 2; }
      box(1.75, 0.22, 1.75, 'adobeDark', bx, h + bh + 0.1, bz, {parent: g, r: 0.04}); } };
  { const r = rnd(77); let n = 0;
    for (let i = 0; i < 420 && n < 95; i++) { const x = lerp(-110, 110, r()), z = lerp(-18, -150, r());
      if (x > -14 && x < 28 && z > -19) continue; if (x > 24 && x < 48 && z > -64 && z < -12) continue;
      const w = 4.5 + r() * 3, d = 4 + r() * 3, h = 2.6 + r() * 1.6; hut(x, z, w, d, h, (r() - 0.5) * 0.3, {dome: r() < 0.35, bg: r() < 0.55 ? 2.5 + r() * 4 : 0}); n++; }
    for (const [x, z] of [[-20, -4], [-30, -6], [-44, -3], [34, -5], [46, -6], [60, -3]]) hut(x, z, 5 + r() * 2, 4.5, 3, (r() - 0.5) * 0.2, {bg: 3 + r() * 2}); }
  { const r = rnd(91); for (let i = 0; i < 60; i++) { const x = lerp(-80, 80, r()), z = lerp(10, 90, r()); if (Math.abs(x) < 16 && z < 50) continue; add(blob(0.18 + r() * 0.3, 900 + i, 0.3, 1.3, 1.2, 0.7, 1), r() < 0.5 ? 'stone' : 'adobeDark', x, S(x, z) + 0.05, z, {cast: false}); } }

  // ── сад Доулатабад: павильон, восьмигранная башня 33 м, длинный бассейн, кипарисы
  { const yb = S(DX, DZ);
    box(12, 7, 10, 'adobe', DX, yb + 3.5, DZ - 1, {r: 0.1}); box(12.4, 0.4, 10.4, 'adobeDark', DX, yb + 7.1, DZ - 1, {r: 0.06});
    for (const dx of [-3.6, 0, 3.6]) { box(2.2, 4.2, 0.2, 'adobeDark', DX + dx, yb + 2.5, DZ + 4.08, {r: 0.04}); }
    const tH = DH - 7.3; add(new THREE.CylinderGeometry(3, 3.2, tH, 8, 1), 'adobe', DX, yb + 7.3 + tH / 2, DZ, {rot: [0, Math.PI / 8, 0]});
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, m = box(0.6, 5, 0.3, 'glassDark', DX + 2.95 * Math.sin(a), yb + DH - 4, DZ + 2.95 * Math.cos(a), {r: 0.03}); m.rotation.y = a; }
    add(new THREE.CylinderGeometry(3.5, 3.5, 0.6, 8, 1), 'adobeDark', DX, yb + DH + 0.3, DZ, {rot: [0, Math.PI / 8, 0]});
    for (const y of [yb + 20, yb + 24]) for (const a of [0, Math.PI / 2]) cyl(0.09, 0.09, 7.4, 'beam', DX, y, DZ, {seg: 6, rot: [0, a, Math.PI / 2]});
    box(2.6, 0.5, 20, 'stone', DX, yb + 0.25, DZ + 15.2, {r: 0.04, cast: false});
    const lp = add(new THREE.PlaneGeometry(2, 19.4), 'water', DX, yb + 0.56, DZ + 15.2, {rot: [-Math.PI / 2, 0, 0], cast: false, mat: {water: true, opacity: 0.9, smooth: true}}); lp.renderOrder = 4;
    for (let z = DZ + 7; z < DZ + 26; z += 3.6) { cypress(DX - 4, z, 6.5, 200 + z); cypress(DX + 4, z + 1.8, 6.2, 300 + z); } }
  // мерка 33 м с делениями по этажам (3 м)
  const measG = new THREE.Group(); measG.position.set(DX + 4.6, S(DX, DZ), DZ + 6.2); scene.add(measG);
  const measBar = box(0.45, 1, 0.3, 'dash', 0, 0.5, 0, {parent: measG, r: 0.02, mat: {emissive: true, ei: 0.35}});
  const ticks = []; for (let k = 1; k <= 10; k++) ticks.push(box(1.3, 0.22, 0.3, 'dash', 0.4, k * 3, 0, {parent: measG, r: 0.02, mat: {emissive: true, ei: 0.35}}));

  const clouds = [cloud(sky, -60, 70, -170, 6, 61), cloud(sky, 40, 78, -190, 7, 62), cloud(sky, 110, 64, -160, 5, 63)];

  // ── градусники: снаружи (двор) и в подвале
  const therm = (x, y0, h) => { box(0.8, h + 0.5, 0.16, 'white', x, y0 + (h + 0.5) / 2, -0.55, {r: 0.06, cast: false});
    add(new THREE.SphereGeometry(0.22, 10, 8), 'red', x, y0 + 0.35, -0.42, {cast: false});
    const col = box(0.14, 1, 0.1, 'red', x, 0, -0.42, {r: 0.02, cast: false}); for (let k = 1; k < 6; k++) box(0.3, 0.04, 0.05, 'dark', x + 0.2, y0 + 0.5 + k * h / 6, -0.45, {r: 0.005, cast: false}); return {col, y0: y0 + 0.5, h}; };
  const tOut = therm(8.4, G0 + 0.15, 3.0), tIn = therm(5.8, -3.95, 2.6);
  const setCol = (th, v) => { const L = Math.max(0.01, th.h * v); th.col.scale.y = L; th.col.position.y = th.y0 + L / 2; };

  // ── потоки воздуха: стрелки-конусы по путям
  const V = (a) => a.map((p) => new THREE.Vector3(...p));
  const pathW = new THREE.CatmullRomCurve3(V([[-24, 16, ZC], [-13, 15.9, ZC], [-9.2, 15.7, ZC], [-7.6, 14.2, -1.5], [-7.6, 8, -1.5], [-7.6, 1, -1.5], [-7.4, -2.3, -1.5], [-5.5, -3.1, -1.8],
    [-2, -3.2, -2.4], [1.5, -3.25, -2.6], [4.4, -2.8, -4.4], [5.1, -1.2, -6.6], [5.0, 1.2, -6.8], [3.2, 2.4, -4], [-1, 2.6, -2.2], [-4.4, 2.3, -1.6], [-6.05, 3.2, -1.5],
    [-6.05, 8, -1.5], [-6.05, 14.2, -1.5], [-4.6, 15.8, ZC], [-1, 16.6, ZC], [10, 17.6, ZC]]), false, 'centripetal');
  const pathA = new THREE.CatmullRomCurve3(V([[2.2, -3.3, -2.8], [-2, -3.1, -2.2], [-6.2, -2.8, -1.6], [-7.6, -1.4, -1.5], [-7.6, 4, -1.5], [-7.6, 14.2, -1.5], [-9.2, 15.9, ZC], [-13, 17.4, ZC], [-18, 19, ZC]]), false, 'centripetal');
  const pathB = new THREE.CatmullRomCurve3(V([[3, -3.3, -3.2], [4.6, -2.6, -5], [5.1, -0.8, -6.7], [4.8, 1.4, -6.6], [2.6, 2.4, -3.6], [-2, 2.5, -1.9], [-4.6, 2.3, -1.6], [-6.05, 3.4, -1.5], [-6.05, 14.2, -1.5], [-4.6, 15.9, ZC], [-1, 17.4, ZC], [4, 19, ZC]]), false, 'centripetal');
  const cHot = new THREE.Color('#f07a3c'), cCold = new THREE.Color('#3f8fe8'), cMid = new THREE.Color('#f6ead2');
  const mix3 = (c, k) => (k < 0.5 ? c.copy(cHot).lerp(cMid, k * 2) : c.copy(cMid).lerp(cCold, k * 2 - 1));
  const coneG = new THREE.ConeGeometry(0.17, 0.62, 8); coneG.rotateX(Math.PI / 2);
  const mkSet = (curve, n, speed, colF) => { const L = []; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(coneG, new THREE.MeshBasicMaterial({color: '#fff'})); m.renderOrder = 8; scene.add(m); L.push(m); } return {curve, L, speed, colF}; };
  const colW = (u) => { const c = new THREE.Color(); if (u < 0.12) return c.copy(cHot); if (u < 0.42) return mix3(c, sm((u - 0.12) / 0.3)); if (u < 0.7) return c.copy(cCold); return mix3(c, 1 - sm((u - 0.7) / 0.18)); };
  const colS = (u) => mix3(new THREE.Color(), 1 - sm((u - 0.35) / 0.4));
  const sets = {wf: mkSet(pathW, 64, 0.032, colW), sa: mkSet(pathA, 26, 0.05, colS), sb: mkSet(pathB, 30, 0.042, colS)};
  const tmpP = new THREE.Vector3(), tmpQ = new THREE.Vector3();
  const runSet = (S_, t, on) => S_.L.forEach((m, i) => { const u = ((i / S_.L.length + t * S_.speed) % 1 + 1) % 1;
    const v = on * sm(u / 0.04) * sm((1 - u) / 0.05); m.visible = v > 0.02; if (!m.visible) return;
    S_.curve.getPointAt(u, tmpP); S_.curve.getPointAt(Math.min(1, u + 0.004), tmpQ); m.position.copy(tmpP); m.lookAt(tmpQ); m.scale.setScalar(v); m.material.color.copy(S_.colF(u)); });

  // ── полосы ветра
  const streakG = new THREE.BoxGeometry(3.2, 0.13, 0.13), streakM = new THREE.MeshBasicMaterial({color: '#fbf6ec'});
  const streaks = []; { const r = rnd(55); for (let i = 0; i < 34; i++) { const m = new THREE.Mesh(streakG, streakM); m.userData = {x0: r() * 90, y: lerp(9, 24, r()), z: lerp(-12, -5, r()), s: 0.8 + r() * 0.5, noLine: true}; m.renderOrder = 7; scene.add(m); streaks.push(m); } }

  // ── пар над бассейном
  const evM = new THREE.MeshBasicMaterial({color: '#f4fbff', transparent: true, opacity: 0.26, depthWrite: false});
  const wisps = []; for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(blob(0.16, 400 + i, 0.2, 1.5, 1.4, 0.7, 1), evM); m.userData.noLine = true; m.renderOrder = 6; scene.add(m); wisps.push(m); }

  const cTw = new THREE.Color(COL.adobe), cTh = new THREE.Color('#e9a273');
  const animate = (q) => {
    const t = q.t ?? 0, L = sm(q.lid ?? 1);
    lid.visible = L < 0.995; lid.position.set(0, -34 * L * L, 0);
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    const wd = q.wind ?? 0;
    streaks.forEach((m) => { const d = m.userData, x = -45 + ((d.x0 + t * 9 * d.s) % 90); m.position.set(x, d.y, d.z); const v = wd * sm((x + 45) / 8) * sm((45 - x) / 8) * (Math.abs(d.z - ZC) < 4.5 ? sm((Math.abs(x + 6.8) - 4.5) / 4) : 1) * (1 - sm((Math.hypot(x + 6.8, d.z - ZC) - 11) / 4)); m.visible = v > 0.02; m.scale.set(Math.max(0.01, v), 1, 1); });
    runSet(sets.wf, t, q.wf ?? 0); runSet(sets.sa, t, q.sf ?? 0); runSet(sets.sb, t, q.sf ?? 0);
    towerM.color.copy(cTw).lerp(cTh, sm(q.heat ?? 0));
    setCol(tOut, 0.86); setCol(tIn, lerp(0.86, 0.56, sm(q.tin ?? 0)));
    const ev = q.evap ?? 0; wisps.forEach((m, i) => { const u = ((hash3(i, 2, 3) + t * 0.25) % 1 + 1) % 1, x = -0.6 + (i % 6) * 0.85 + 0.3 * Math.sin(i * 2.3), z = i < 6 ? -2.4 : -4.6;
      m.position.set(x + u * 0.4, -3.5 + u * 1.5, z); const v = ev * sm(u / 0.2) * (1 - sm((u - 0.6) / 0.4)); m.visible = v > 0.02; m.scale.setScalar(Math.max(0.01, v * (0.7 + u))); });
    const ms = sm(q.meas ?? 0), mh = Math.max(0.01, DH * ms); measBar.scale.y = mh; measBar.position.y = mh / 2; ticks.forEach((m, k) => { m.visible = (k + 1) * 3 < mh; });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
