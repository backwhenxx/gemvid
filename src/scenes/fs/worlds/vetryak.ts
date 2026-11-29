// @ts-nocheck
// Мир «Как устроен ветряк» (29.11): ветряк (1 ед. = 10 м: башня 14, лопасть 11,6) в поле у деревни, рядом футбольное поле
// и запасная лопасть на тягачах; вдали ещё ветряки на холмах. Крышка гондолы (x>0) и передняя половина башни уезжают (cut):
// вал → шестерни редуктора → генератор, кабель в башне, ток бежит в деревню. Структура как gradirnya.ts.
// q: t, cut (0 целый → 1 разрез), yaw/wdir (градусы), pitch (0 → 1 = ребром), amps (ток), wind, storm, ts/td (абс. секунды остановки ротора), gear (подсветка).
import * as THREE from 'three';
import {makeKit, hills, ground, rnd, sm, lerp, vnoise, hash3, house} from '../kit';

export const NEAR = 0.5;
export function S(x, z) { return 1.2 * sm((-z - 32) / 18) * (0.6 + 0.4 * Math.sin(x * 0.09)) + 0.12 * vnoise(x * 0.3, 2, z * 0.3) * sm((-z - 18) / 6); }
export function SF(x, z) { return 0.12 * vnoise(x * 0.3, 5, z * 0.3) * sm((z - 6) / 6) + 14 * sm((z - 70) / 70) * (0.55 + 0.45 * Math.sin(x * 0.05 + 1.3)) + 2 * vnoise(x * 0.08, 7, z * 0.08) * sm((z - 60) / 30); }
const TZ = -4, YH = 14, AY = 0.62, HZ = 1.2, W = 0.8; // башня в z=TZ; ось вала в гондоле на высоте AY; ступица на z=HZ (локально)
const rTow = (y) => lerp(0.42, 0.22, y / YH);
const LB = [null, -0.8, -3.5, -9, -30];
const LAYERS = ['soil', 'clay', 'sand', 'rock'];
const COL = {soil: '#7a5a48', clay: '#d8956a', sand: '#ecd3a0', rock: '#8a8fa6', tower: '#f1ede4', towerIn: '#b9b3a8', cutC: '#8f897f', nac: '#ece7dc',
  gearC: '#c9a24a', gearD: '#7d8590', genC: '#c8743a', genS: '#e8c070', cable: '#f0c030', tip: '#d84a3a', field: '#6fae4c', line: '#f6f3ea',
  road: '#6a6c74', truck: '#3f7fc0', field2: '#c9b56a', field3: '#a9c46a', pole: '#8a644c', wire: '#3a3c44', trafo: '#8a9a8a'};
const base = (k, x) => (k === 0 ? S(x, 0) : LB[k] + 0.1 * Math.sin(x * 0.6 + k * 1.7));
const RH = [0, YH + AY, TZ + HZ]; // центр ротора (до поворота гондолы)
const FX = 14, FZ = -9, FL = 10.5, FW = 6.8; // футбольное поле 105 × 68 м
export const T = {
  tip: [5.8, YH + AY - 10.05, TZ + HZ], blade: [-6.5, YH + AY + 5.5, TZ + HZ], tower: [-0.3, 7, TZ + 0.4], rotor: [0, YH + AY, TZ + HZ + 0.4],
  nacelle: [-0.2, YH + 1.05, TZ - 0.6], shaft: [0.05, YH + AY, TZ + 0.45], gear: [0.05, YH + AY + 0.15, TZ - 0.25], gen: [0.1, YH + 0.4, TZ - 0.9],
  cable: [0, 9, TZ - 0.1], village: [-14, 1.2, -13], spare: [14, 0.5, -14.5], field: [FX, 0.15, FZ], vane: [-0.25, YH + 1.5, TZ - 1.25],
  yawRing: [0.25, YH + 0.05, TZ + 0.2], root: [0.75, YH + AY + 1.0, -3.0], storm: [-8, 22, -10],
};
export const CAMS = {
  hook: {pos: [5, 6, 13], look: [0.5, 12.5, TZ], fov: 40},
  wide: {pos: [9, 10, 44], look: [5, 9, -8], fov: 40},
  front: {pos: [0.5, 11, 33], look: [0, 12.5, TZ], fov: 40},
  rear: {pos: [14, 16, -9], look: [0, YH + 0.5, TZ - 0.3], fov: 40},
  side: {pos: [3.4, 16.0, -7.4], look: [0, YH + 0.45, TZ - 0.4], fov: 40},
  gear: {pos: [1.9, 15.1, -6.2], look: [0, YH + 0.5, TZ - 0.5], fov: 40},
  tower: {pos: [4, 9, 12], look: [0, 8, TZ], fov: 40},
  village: {pos: [3, 7, -9], look: [-10, 2, -13], fov: 40},
  roof: {pos: [-3.0, 16.4, -7.4], look: [-0.1, YH + 1.0, TZ - 0.6], fov: 40},
  yaw: {pos: [-9, 18, 9], look: [0, YH + 0.3, TZ], fov: 40},
  pitch: {pos: [0.5, 17.6, -8.1], look: [0.77, 15.6, -3.1], fov: 40},
  storm: {pos: [-22, 10, -20], look: [0, 12, TZ], fov: 40},
  stormc: {pos: [-6, 15.5, -10], look: [0.6, 14.6, -3.4], fov: 40},
  end: {pos: [-16, 7, -30], look: [2, 11, -6], fov: 40},
  cover: {pos: [9, 7, 27], look: [1.5, 12, TZ], fov: 40},
};

// угол ротора: ровно W рад/с, с момента ts за td секунд плавно до нуля (интеграл 1 − smoothstep)
const rotA = (t, ts, td) => { if (t <= ts) return W * t; const u = Math.min(1, (t - ts) / td); return W * (ts + td * (u - u * u * u + u * u * u * u / 2)); };

// полоса среза башни в плоскости z=TZ между внутренним и внешним радиусом (s = ±1 сторона)
function towerStrip(s, th, n = 16) {
  const P = []; for (let i = 0; i < n; i++) { const a = YH * i / n, b = YH * (i + 1) / n;
    const q = [[s * (rTow(a) - th), a], [s * rTow(a), a], [s * rTow(b), b], [s * (rTow(b) - th), b]], o = s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    for (const k of o) P.push(q[k][0], q[k][1], TZ + 0.003); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; }

// лопасть вдоль +y: профиль радиуса, сплющивание по z (хорда — по x)
function bladeGeo(y0, y1, sc = 1) {
  const R = (y) => (y < 0.9 ? 0.15 : y < 2.5 ? lerp(0.15, 0.25, (y - 0.9) / 1.6) : y < 6 ? lerp(0.25, 0.15, (y - 2.5) / 3.5) : lerp(0.15, 0.03, (y - 6) / 5.6));
  const pts = []; const N = 18; for (let i = 0; i <= N; i++) { const y = lerp(y0, y1, i / N); pts.push(new THREE.Vector2(Math.max(0.008, R(y)) * sc, y * sc)); }
  const g = new THREE.LatheGeometry(pts, 10); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / sc, f = y < 0.9 ? 1 : y < 2.5 ? lerp(1, 0.28, (y - 0.9) / 1.6) : 0.28; p.setZ(i, p.getZ(i) * f); }
  g.computeVertexNormals(); return g; }

export function build(scene, sky) {
  const K = makeKit(scene, COL);
  const {add, box, cyl, blob, cloud, fir, tree} = K;
  ground(K, S, 'grass', -120, 120, -60, 0.9);
  // земля и холмы ПЕРЕД срезом (z>0): камеры, смотрящие на +z, не видят края мира
  { const nx = Math.round(240 / 0.9), nz = Math.round(200 / 0.9), P = [], I = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { let x = lerp(-120, 120, i / nx), z = lerp(0, 200, j / nz);
      if (j > 0 && j < nz && i > 0 && i < nx) { x += (hash3(i, j, 11) - 0.5) * 0.5; z += (hash3(i, j, 12) - 0.5) * 0.5; }
      P.push(x, SF(x, z) + (j > 0 ? (hash3(i, j, 13) - 0.5) * 0.18 : 0), z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); add(g, 'grass', 0, 0, 0, {cast: false}); }
  hills(K, 'hillMid', -59.5, -95, (x, z) => S(x, -60) + 6 * sm((-z - 60) / 30) * (0.55 + 0.45 * Math.sin(x * 0.07 + 0.8)) + vnoise(x * 0.12, 0, z * 0.12), 3);
  hills(K, 'hillFar', -92, -180, (x, z) => 3 + 16 * sm((-z - 92) / 60) * (0.55 + 0.45 * Math.sin(x * 0.04 + 2.5)) + 3 * vnoise(x * 0.06, 3, z * 0.06), 6);

  // ── башня: задняя половина (снаружи + изнутри + срез), передняя половина — группа tfront
  const TH = 0.03;
  cyl(rTow(YH), rTow(0), YH, 'tower', 0, YH / 2, TZ, {seg: 20, ts: Math.PI / 2, tl: Math.PI, open: true, mat: {smooth: true}});
  cyl(rTow(YH) - TH, rTow(0) - TH, YH, 'towerIn', 0, YH / 2, TZ, {seg: 20, ts: Math.PI / 2, tl: Math.PI, open: true, cast: false, mat: {smooth: true, side: THREE.BackSide}});
  for (const s of [-1, 1]) add(towerStrip(s, TH), 'cutC', 0, 0, 0, {cast: false});
  const tfront = new THREE.Group(); scene.add(tfront);
  cyl(rTow(YH), rTow(0), YH, 'tower', 0, YH / 2, TZ, {seg: 20, ts: -Math.PI / 2, tl: Math.PI, open: true, parent: tfront, mat: {smooth: true}});
  box(0.26, 0.42, 0.06, 'door', 0, 0.36, TZ + rTow(0.36) + 0.01, {parent: tfront, r: 0.01});
  // внутри: кабель по задней стенке и площадки
  const cabZ = TZ - 0.1; cyl(0.03, 0.03, YH - 0.3, 'cable', 0, (YH - 0.3) / 2 + 0.3, cabZ, {seg: 6, cast: false});
  for (const y of [3.5, 7, 10.5]) cyl(rTow(y) - TH - 0.01, rTow(y) - TH - 0.01, 0.05, 'cutC', 0, y, TZ, {seg: 16, ts: Math.PI / 2, tl: Math.PI, cast: false});
  // фундамент, трансформатор, дорожка
  cyl(0.75, 0.8, 0.16, 'concrete', 0, 0.06, TZ, {seg: 20, cast: false});
  box(0.55, 0.42, 0.45, 'trafo', 1.25, 0.24, TZ + 0.9, {r: 0.03}); box(0.62, 0.05, 0.52, 'roof', 1.25, 0.47, TZ + 0.9, {r: 0.02});
  box(0.6, 0.04, 6.0, 'gravel', 0, 0.07, TZ - 7.4, {r: 0.01, cast: false});

  // ── голова (поворачивается целиком): опорное кольцо, гондола (задняя половина + крышка lid), начинка, ротор
  const head = new THREE.Group(); head.position.set(0, YH, TZ); scene.add(head);
  cyl(0.3, 0.3, 0.1, 'gearD', 0, 0.05, 0, {parent: head, seg: 20});
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; box(0.05, 0.06, 0.04, 'gearD', 0.31 * Math.sin(a), 0.05, 0.31 * Math.cos(a), {parent: head, r: 0.005, rot: [0, a, 0], cast: false}); }
  for (const zx of [[0.2, 0.15], [-0.2, -0.15]]) cyl(0.05, 0.05, 0.16, 'casing', zx[0], 0.2, zx[1], {parent: head, seg: 8});
  const NX = 0.45, Y0 = 0.1, Y1 = 1.18, Z0 = -1.5, Z1 = 0.72, WT = 0.05, NH = Y1 - Y0, NL = Z1 - Z0, ZC = (Z0 + Z1) / 2;
  const half = (s, parent) => {
    box(WT, NH, NL, 'nac', s * (NX - WT / 2), Y0 + NH / 2, ZC, {parent, r: 0.015});
    box(NX - WT, WT, NL, 'nac', s * (NX - WT) / 2, Y1 - WT / 2, ZC, {parent, r: 0.015});
    box(NX - WT, WT, NL, 'nac', s * (NX - WT) / 2, Y0 + WT / 2, ZC, {parent, r: 0.015});
    box(NX - WT, NH - 2 * WT, WT, 'nac', s * (NX - WT) / 2, Y0 + NH / 2, Z0 + WT / 2, {parent, r: 0.015});
    box(NX - WT, NH - 2 * WT, WT, 'nac', s * (NX - WT) / 2, Y0 + NH / 2, Z1 - WT / 2, {parent, r: 0.015});
  };
  half(-1, head);
  const lid = new THREE.Group(); head.add(lid); half(1, lid);
  // на крыше (задняя половина): флюгер, ветромер-чашки, красный огонь
  const mast = (x, z) => cyl(0.012, 0.012, 0.3, 'metal', x, Y1 + 0.15, z, {parent: head, seg: 6});
  mast(-0.25, -1.25); mast(-0.25, -0.95);
  const vane = new THREE.Group(); vane.position.set(-0.25, Y1 + 0.3, -0.95); head.add(vane);
  box(0.02, 0.02, 0.3, 'metal', 0, 0, -0.05, {parent: vane, r: 0.005}); box(0.012, 0.14, 0.12, 'tip', 0, 0.02, -0.17, {parent: vane, r: 0.004});
  const cups = new THREE.Group(); cups.position.set(-0.25, Y1 + 0.32, -1.25); head.add(cups);
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; box(0.16, 0.012, 0.012, 'metal', 0.08 * Math.cos(a), 0, 0.08 * Math.sin(a), {parent: cups, rot: [0, -a, 0], r: 0.004});
    add(new THREE.SphereGeometry(0.035, 8, 6, 0, Math.PI), 'metal', 0.16 * Math.cos(a), 0, 0.16 * Math.sin(a), {parent: cups, rot: [0, -a, 0], mat: {side: THREE.DoubleSide}}); }
  add(new THREE.SphereGeometry(0.03, 8, 6), 'tip', -0.1, Y1 + 0.03, -1.4, {parent: head, mat: {emissive: true, ei: 0.8}});
  // начинка: главный вал с фланцем, подшипник, шестерни, быстрый вал, генератор, шкаф
  const shaft = new THREE.Group(); shaft.position.set(0, AY, 0); head.add(shaft);
  cyl(0.08, 0.08, 1.3, 'gearD', 0, 0, 0.35, {parent: shaft, rot: [Math.PI / 2, 0, 0], seg: 12});
  cyl(0.15, 0.15, 0.05, 'gearD', 0, 0, 0.05, {parent: shaft, rot: [Math.PI / 2, 0, 0], seg: 16});
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; box(0.035, 0.035, 0.07, 'cable', 0.11 * Math.cos(a), 0.11 * Math.sin(a), 0.05, {parent: shaft, r: 0.006, cast: false}); }
  box(0.32, 0.3, 0.26, 'casing', 0, AY - 0.06, 0.38, {parent: head, r: 0.03}); box(0.36, 0.28, 0.22, 'casing', 0, 0.29, 0.38, {parent: head, r: 0.02});
  const GZ = -0.25, RB = 0.2, RS = 0.08, SY = AY - (RB + RS - 0.01);
  const gear = (r, n, w, role) => { const g = new THREE.Group(); cyl(r - 0.02, r - 0.02, w, role, 0, 0, 0, {parent: g, rot: [Math.PI / 2, 0, 0], seg: 24});
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; box(0.045, 0.04, w, role, (r - 0.005) * Math.cos(a), (r - 0.005) * Math.sin(a), 0, {parent: g, rot: [0, 0, a], r: 0.006, cast: false}); } return g; };
  const gB = gear(RB, 22, 0.07, 'gearC'); gB.position.set(0, AY, GZ); head.add(gB);
  const gS = gear(RS, 9, 0.07, 'gearC'); gS.position.set(0, SY, GZ); head.add(gS);
  cyl(0.29, 0.29, 0.34, 'gearD', 0, (AY + SY) / 2, GZ - 0.02, {parent: head, rot: [Math.PI / 2, 0, 0], seg: 20, ts: Math.PI, tl: Math.PI, open: true, mat: {side: THREE.DoubleSide}});
  box(0.36, 0.06, 0.4, 'casing', -0.03, Y0 + WT + 0.03, GZ - 0.02, {parent: head, r: 0.01});
  cyl(0.032, 0.032, 0.42, 'gearD', 0, SY, GZ - 0.24, {parent: head, rot: [Math.PI / 2, 0, 0], seg: 8});
  const GY = SY, GR = 0.16; // генератор на оси быстрого вала
  cyl(GR, GR, 0.5, 'genC', 0, GY, -0.72, {parent: head, rot: [Math.PI / 2, 0, 0], seg: 18});
  const genR = new THREE.Group(); genR.position.set(0, GY, -0.72); head.add(genR);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; box(0.04, 0.03, 0.46, 'genS', (GR + 0.008) * Math.cos(a), (GR + 0.008) * Math.sin(a), 0, {parent: genR, rot: [0, 0, a], r: 0.006, cast: false}); }
  for (const z of [-0.55, -0.9]) box(0.24, GY - GR - Y0 - WT + 0.03, 0.06, 'casing', 0, (GY - GR + Y0 + WT) / 2 + 0.01, z, {parent: head, r: 0.01});
  box(0.18, 0.5, 0.2, 'trafo', -0.28, Y0 + WT + 0.25, -1.25, {parent: head, r: 0.02});
  // кабель от генератора вниз в башню
  K.pipe([[0, GY - 0.1, -1.0], [0, Y0 + 0.08, -1.0], [0, Y0 + 0.08, -0.1], [0, -0.3, -0.1]], 0.025, 'cable', {parent: head, bend: 0.08});
  // ротор: обтекатель + 3 лопасти (поворот в корне = pitch)
  const rotor = new THREE.Group(); rotor.position.set(0, AY, HZ); head.add(rotor);
  add(new THREE.SphereGeometry(0.34, 16, 12), 'nac', 0, 0, 0.05, {parent: rotor, mat: {smooth: true}}).scale.set(1, 1, 1.35);
  const pitchG = [];
  for (let i = 0; i < 3; i++) { const arm = new THREE.Group(); arm.rotation.z = i * Math.PI * 2 / 3; rotor.add(arm);
    const pg = new THREE.Group(); arm.add(pg); pitchG.push(pg);
    add(bladeGeo(0.25, 10.8), 'tower', 0, 0, 0, {parent: pg, mat: {smooth: true}});
    add(bladeGeo(10.8, 11.6), 'tip', 0, 0, 0, {parent: pg, mat: {smooth: true}});
    cyl(0.17, 0.17, 0.08, 'gearD', 0, 0.36, 0, {parent: arm, seg: 14}); }

  // ── дальние ветряки на холмах (упрощённые, крутятся вместе)
  const far = [];
  const mini = (x, z, s, ph) => { const g = new THREE.Group(); const y = z < -60 ? S(x, -60) + 6 * sm((-z - 60) / 30) * (0.55 + 0.45 * Math.sin(x * 0.07 + 0.8)) - 0.3 : S(x, z) - 0.1; g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g);
    cyl(0.22, 0.42, YH, 'tower', 0, YH / 2, 0, {parent: g, seg: 12, cast: false}); box(0.8, 0.9, 2.0, 'nac', 0, YH + 0.55, -0.4, {parent: g, r: 0.08, cast: false});
    const r = new THREE.Group(); r.position.set(0, YH + 0.6, 0.75); g.add(r); add(new THREE.SphereGeometry(0.32, 12, 8), 'nac', 0, 0, 0, {parent: r, cast: false});
    for (let i = 0; i < 3; i++) { const a = new THREE.Group(); a.rotation.z = i * Math.PI * 2 / 3; r.add(a); add(bladeGeo(0.25, 10.8), 'tower', 0, 0, 0, {parent: a, cast: false}); add(bladeGeo(10.8, 11.6), 'tip', 0, 0, 0, {parent: a, cast: false}); }
    far.push({r, ph}); };
  mini(-30, -48, 0.8, 0.7); mini(-48, -70, 0.85, 2.1); mini(28, -62, 0.8, 1.3); mini(45, -80, 0.9, 0.2); mini(-12, -82, 0.75, 2.9); mini(12, -95, 0.7, 1.9);

  // ── футбольное поле и запасная лопасть на тягачах (на дороге)
  box(FL + 0.6, 0.1, FW + 0.6, 'field', FX, 0.07, FZ, {r: 0.02, cast: false});
  const ln = (w, d, x, z) => box(w, 0.03, d, 'line', x, 0.13, z, {r: 0.005, cast: false});
  ln(FL, 0.12, FX, FZ - FW / 2); ln(FL, 0.12, FX, FZ + FW / 2); ln(0.12, FW, FX - FL / 2, FZ); ln(0.12, FW, FX + FL / 2, FZ); ln(0.12, FW, FX, FZ);
  for (const s of [-1, 1]) { ln(0.12, 4.0, FX + s * (FL / 2 - 1.65), FZ); ln(1.65, 0.12, FX + s * (FL / 2 - 0.82), FZ - 2); ln(1.65, 0.12, FX + s * (FL / 2 - 0.82), FZ + 2);
    box(0.06, 0.25, 0.75, 'line', FX + s * (FL / 2 + 0.05), 0.25, FZ, {r: 0.01}); }
  { const c = new THREE.RingGeometry(0.85, 0.97, 32); add(c, 'line', FX, 0.125, FZ, {rot: [-Math.PI / 2, 0, 0], cast: false}); }
  const RZ = -14.5;
  box(240, 0.06, 1.6, 'road', 0, 0.06, RZ, {r: 0.01, cast: false});
  { const bl = add(bladeGeo(0.25, 10.8), 'tower', 8.6, 0.55, RZ, {rot: [0, 0, -Math.PI / 2]}); add(bladeGeo(10.8, 11.6), 'tip', 8.6, 0.55, RZ, {rot: [0, 0, -Math.PI / 2]});
    // тягач спереди (у комля) и тележка сзади
    box(0.9, 0.35, 0.5, 'truck', 7.9, 0.33, RZ, {r: 0.05}); box(0.4, 0.3, 0.48, 'glassDark', 7.65, 0.62, RZ, {r: 0.04});
    box(1.2, 0.1, 0.5, 'metal', 9.0, 0.32, RZ, {r: 0.02}); box(0.8, 0.26, 0.5, 'metal', 16.5, 0.32, RZ, {r: 0.02});
    for (const x of [7.6, 8.2, 9.0, 9.5, 16.2, 16.8]) for (const s of [-1, 1]) cyl(0.1, 0.1, 0.08, 'tyre', x, 0.16, RZ + s * 0.26, {rot: [Math.PI / 2, 0, 0], seg: 10}); }

  // ── деревня: домики (масштаб 0.22), ЛЭП от трансформатора
  const houses = [[-14, -13, 0.22, 0], [-17.5, -11.5, 0.2, 0.4], [-11, -16.5, 0.21, -0.3], [-19, -16, 0.22, 0.2]];
  for (const [x, z, s, ry] of houses) { const g = new THREE.Group(); g.position.set(x, S(x, z) + 0.02, z); g.scale.setScalar(s); g.rotation.y = ry; scene.add(g); house(K, 0, -2.2, 2.2, {parent: g}); }
  const poles = [[1.25, TZ + 2.2], [-2.8, -7.0], [-6.8, -9.6], [-10.8, -12.2]];
  for (const [x, z] of poles) { cyl(0.04, 0.05, 1.1, 'pole', x, 0.55, z, {seg: 6}); box(0.5, 0.05, 0.05, 'pole', x, 1.05, z, {r: 0.01, rot: [0, Math.atan2(-2.6, -4), 0]}); }
  for (let i = 0; i < poles.length - 1; i++) { const a = new THREE.Vector3(poles[i][0], 1.08, poles[i][1]), b = new THREE.Vector3(poles[i + 1][0], 1.08, poles[i + 1][1]);
    const L = a.distanceTo(b), m = add(new THREE.CylinderGeometry(0.03, 0.03, L, 5), 'wire', (a.x + b.x) / 2, 1.08, (a.z + b.z) / 2, {cast: false}); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); }
  // путь тока: верх башни → по кабелю вниз → трансформатор → по столбам → в деревню
  const PP = [[0, YH - 0.3, cabZ], [0, 0.4, cabZ], [0, 0.4, TZ + 0.9], [1.25, 0.45, TZ + 0.9], [1.25, 1.08, TZ + 2.2], ...poles.slice(1).map(([x, z]) => [x, 1.08, z]), [-13.2, 0.7, -12.8]];
  const path = new THREE.CurvePath(); for (let i = 0; i < PP.length - 1; i++) path.add(new THREE.LineCurve3(new THREE.Vector3(...PP[i]), new THREE.Vector3(...PP[i + 1])));
  // поля, деревья, облака
  { const r = rnd(5); for (let i = 0; i < 9; i++) { const x = lerp(-50, 50, (i + 0.5) / 9), z = lerp(-28, -50, r()); box(8 + r() * 4, 0.08, 5 + r() * 4, i % 2 ? 'field2' : 'field3', x, S(x, z) + 0.2, z, {r: 0.02, cast: false}); } }
  { const r = rnd(9); let n = 0; for (let i = 0; i < 700 && n < 80; i++) { const x = lerp(-55, 55, r()), z = lerp(-3, -58, r());
    if (Math.abs(z - RZ) < 1.4) continue; if (x > FX - FL / 2 - 1 && x < FX + FL / 2 + 1 && z > FZ - FW / 2 - 1 && z < FZ + FW / 2 + 1) continue;
    if (x * x + (z - TZ) ** 2 < 16) continue; if (x < -9 && x > -21 && z < -9 && z > -19) continue; if (Math.abs(x) < 1 && z < TZ && z > TZ - 11) continue;
    if (x > -12 && x < 3 && z > -14 && z < -3 && Math.abs((z + 4) - (x - 1.25) * 0.65) < 1.2) continue;
    if (r() < 0.6) fir(x, S(x, z) - 0.05, z, 0.32 + r() * 0.15); else tree(x, S(x, z) - 0.05, z, 0.6, 0.32 + r() * 0.12, 20 + n); n++; } }
  { const r = rnd(31); for (let i = 0; i < 8; i++) { const x = lerp(-60, 60, (i + 0.5) / 8) + (r() - 0.5) * 6, z = lerp(50, 85, r()); box(9 + r() * 5, 0.08, 6 + r() * 4, i % 2 ? 'field2' : 'field3', x, SF(x, z) + 0.2, z, {r: 0.02, cast: false}); }
    let n = 0; for (let i = 0; i < 400 && n < 60; i++) { const x = lerp(-70, 70, r()), z = lerp(4, 90, r()); if (z < 50 && Math.abs(x - 2) < 28) continue;
      if (r() < 0.6) fir(x, SF(x, z) - 0.05, z, 0.35 + r() * 0.15); else tree(x, SF(x, z) - 0.05, z, 0.6, 0.34 + r() * 0.12, 300 + n); n++; } }
  const clouds = [cloud(sky, -22, 30, -70, 3.0, 51), cloud(sky, 16, 34, -80, 3.4, 52), cloud(sky, 36, 27, -60, 2.4, 53), cloud(sky, -45, 26, -55, 2.2, 54)];
  const stM = new THREE.MeshLambertMaterial({color: '#7d8494', transparent: true, opacity: 0.0, depthWrite: false});
  const storm = []; { const r = rnd(21); for (let i = 0; i < 10; i++) { const m = add(blob(1, 200 + i, 0.18, 1.3, 1.6, 0.7, 1), 'cloud', 0, 0, 0, {material: stM, cast: false, recv: false}); m.userData = {x: lerp(-60, 60, r()), y: lerp(24, 33, r()), z: lerp(-30, -70, r()), s: lerp(4, 7, r())}; m.renderOrder = 6; storm.push(m); } }

  // ── динамика: ток, ветер-штрихи
  const dots = []; { const mat = new THREE.MeshBasicMaterial({color: '#ffd23a'}); for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), mat); m.renderOrder = 8; m.frustumCulled = false; scene.add(m); dots.push(m); } }
  const windM = new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.75, depthWrite: false});
  const wind = []; { const r = rnd(77); for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 3.2), windM); m.userData = {x: lerp(-9, 9, r()), y: lerp(5, 22, r()), o: r(), sp: lerp(0.8, 1.2, r())}; m.renderOrder = 9; m.frustumCulled = false; scene.add(m); wind.push(m); } }
  const gMat = gB.children[0].material;
  const CP = Object.values(CAMS).map((c) => c.pos); // точки камер + промежуточные между любыми двумя — штрихи гаснут рядом
  { const L = CP.slice(); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) for (const f of [0.25, 0.5, 0.75]) CP.push(L[i].map((v, k) => lerp(v, L[j][k], f))); }

  const animate = (q) => {
    const t = q.t ?? 0, cut = q.cut ?? 0, yaw = (q.yaw ?? 0) * Math.PI / 180, wdir = (q.wdir ?? q.yaw ?? 0) * Math.PI / 180, pitch = q.pitch ?? 0, amps = q.amps ?? 0, wd = q.wind ?? 0, st = q.storm ?? 0;
    const ts = q.ts ?? 1e9, td = q.td ?? 4, a = rotA(t, ts, td), run = t <= ts ? 1 : 1 - sm((t - ts) / td);
    const k = sm(cut); lid.visible = tfront.visible = cut < 0.995; lid.position.set(3.5 * k, 1.2 * k, 0); tfront.position.set(22 * k, 0, 0);
    head.rotation.y = yaw;
    rotor.rotation.z = a; shaft.rotation.z = a; gB.rotation.z = a; gS.rotation.z = -a * RB / RS + 0.15; genR.rotation.z = -a * 7;
    pitchG.forEach((g) => { g.rotation.y = pitch * Math.PI / 2; });
    cups.rotation.y = -t * (4 + 6 * st) * Math.max(0.3, run + st); vane.rotation.y = wdir - yaw;
    far.forEach((f) => { f.r.rotation.z = a * 0.9 + f.ph; });
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.25 + 0.06 * i); });
    stM.opacity = 0.85 * sm(st * 1.4);
    storm.forEach((m, i) => { const d = m.userData; m.visible = st > 0.01; m.position.set(((d.x + t * 2.2 + 60) % 120 + 120) % 120 - 60, d.y, d.z); m.scale.setScalar(d.s * Math.max(0.01, sm(st * 1.4))); });
    dots.forEach((m, i) => { const u = ((t * 0.06 + i / dots.length) % 1 + 1) % 1; m.position.copy(path.getPointAt(u)); m.visible = amps > 0.03 && (cut > 0.9 || u > 0.4); m.scale.setScalar(Math.max(0.01, sm(amps * 2)) * (1 - sm((u - 0.95) / 0.05))); });
    const dx = -Math.sin(wdir), dz = -Math.cos(wdir), sp = 1 + 2.2 * st;
    wind.forEach((m, i) => { const d = m.userData, u = ((d.o + t * 0.22 * d.sp * sp) % 1 + 1) % 1, s = lerp(16, -12, u);
      const X = d.x * Math.cos(wdir) + s * -dx, Z = TZ - d.x * Math.sin(wdir) + s * -dz;
      m.position.set(X, d.y, Z); m.rotation.y = wdir;
      let near = 1e9; for (const c of CP) near = Math.min(near, Math.hypot(c[0] - X, c[1] - d.y, c[2] - Z)); const nf = sm((near - 4) / 4);
      const vis = i < 12 ? sm(wd * 1.5) : sm(st * 1.5); m.visible = vis * nf > 0.02; m.scale.set(1, 1, Math.max(0.01, vis * nf * (1 - sm((u - 0.85) / 0.15)) * sm(u / 0.1) * (1 + st))); });
    gMat.emissive && gMat.emissive.setRGB(0.25 * (q.gear ?? 0), 0.18 * (q.gear ?? 0), 0);
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
