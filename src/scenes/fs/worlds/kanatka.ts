// @ts-nocheck
// Мир «Как устроена гондольная канатка» (05.12, «Минута знаний!»), 1 ед. = 1 м. Структура как paternoster/snegpushka.
// Нижняя станция у x≈0, линия уходит в гору по −x. Входящая ветка z=+RC (к станции, по +x), исходящая z=−RC.
// Трос (z=±2.5) не останавливается; кабина (подвес снаружи, z=±2.9) на станции отцепляется: ролик рычага
// наезжает на шину-отжим, пружина сжимается, верхняя губка поднимается, трос уходит вниз на 0,5 м к колесу.
// Кабина катится по рельсу, её тормозят шины (скорость шины = скорость в этой точке), на платформе — 0,5 м/с, двери
// открываются. На выходе всё наоборот + датчик силы зажима (лампа). Время мира — clock(t): два «замедления» (×0,12).
// q: t (глобальное время, с).
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 0.4;
const YC = 5.4, RC = 2.9, RR = 2.5, XB = 6, XS = -16, V = 6, VS = 0.5, N = 20;
// ── часы мира: замедления на отцепке и прицепке
const SLOW = [[19.6, 20.4, 27.2, 28.4], [47.2, 48.0, 54.4, 55.4]], KS = 0.12;
const kAt = (t) => { let k = 1; for (const [a, b, c, d] of SLOW) k = Math.min(k, 1 - (1 - KS) * (sm((t - a) / (b - a)) - sm((t - c) / (d - c)))); return k; };
const CLK = []; { let s = 0; for (let i = 0; i <= 8000; i++) { CLK.push(s); s += kAt(i * 0.01 + 0.005) * 0.01; } }
export const clock = (t) => { if (t <= 0) return t; const i = Math.min(7999, Math.floor(t / 0.01)), f = t / 0.01 - i; return t >= 80 ? CLK[8000] + (t - 80) : lerp(CLK[i], CLK[i + 1], f); };
// ── высоты
const yg = (x) => { if (x >= XS) return YC; const d = XS - x; return YC + 0.32 * (d - 6 * (1 - Math.exp(-d / 6))); };
const drop = (x) => 0.5 * sm((x + 13.2) / 3.2); // трос уходит вниз на станции
const vx = (x) => V + (VS - V) * sm((x + 12) / 12);
// ── петля кабин (план): seg1 вход z=+RC по +x, seg2 поворот у колеса, seg3 выход z=−RC по −x, seg4 поворот наверху
function makeLoop(XT) {
  const L1 = XB - XT, LT = Math.PI * RC, TOT = 2 * L1 + 2 * LT;
  const at = (s) => {
    s = ((s % TOT) + TOT) % TOT;
    if (s < L1) return {x: XT + s, z: RC, yaw: 0, seg: 1};
    s -= L1; if (s < LT) { const a = Math.PI / 2 - s / RC; return {x: XB + RC * Math.cos(a), z: RC * Math.sin(a), yaw: -(a - Math.PI / 2), seg: 2}; }
    s -= LT; if (s < L1) return {x: XB - s, z: -RC, yaw: Math.PI, seg: 3};
    s -= L1; const a = -Math.PI / 2 - s / RC; return {x: XT + RC * Math.cos(a), z: RC * Math.sin(a), yaw: Math.PI - (a + Math.PI / 2), seg: 4};
  };
  const vOf = (p) => (p.seg === 2 ? VS : p.seg === 4 ? V : vx(p.x));
  const DS = 0.05, n = Math.ceil(TOT / DS), TT = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) TT[i + 1] = TT[i] + DS / vOf(at((i + 0.5) * DS));
  const Ttot = TT[n];
  const sOfT = (T) => { T = ((T % Ttot) + Ttot) % Ttot; let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (TT[m] <= T) lo = m; else hi = m; } return (lo + (T - TT[lo]) / (TT[lo + 1] - TT[lo])) * DS; };
  const TofS = (s) => { const i = Math.min(n - 1, Math.floor(s / DS)); return lerp(TT[i], TT[i + 1], s / DS - i); };
  return {XT, L1, TOT, at, vOf, Ttot, sOfT, TofS};
}
// герой (кабина 0) у начала шины-отжима (x=−16,5, вход) в t=20,6; кабина KA защёлкивается (x=−14,8, выход) в t=49,6
const TH = 20.6, TA = 49.6;
let LP, C0, DT, KA;
{
  const err = (XT) => { const lp = makeLoop(XT), d = lp.Ttot / N, sh = -XT - 17.2, sa = lp.L1 + Math.PI * RC + (XB + 14.5);
    const c0 = lp.TofS(sh) - clock(TH), D = clock(TA) + c0 - lp.TofS(sa), k = D / d; return {lp, c0, d, k}; };
  // ищем XT, при котором k — целое (кабина приходит к прицепке точно в TA)
  let best = null;
  for (let XT = -285; XT <= -200; XT += 0.05) { const r = err(XT), m = ((r.k % N) + N) % N, f = Math.abs(m - Math.round(m)); if (!best || f < best.f) best = {...r, f, XT, m}; }
  LP = best.lp; C0 = best.c0; DT = best.d; KA = (Math.round(best.m) % N + N) % N;
}
const XT = LP.XT;
export const cabAt = (k, t) => { const p = LP.at(LP.sOfT(clock(t) + C0 - k * DT)); return p; };
const ygP = (p) => yg(Math.max(p.x, XT));
export const grip = (k, t) => { const p = cabAt(k, t); return [p.x, ygP(p), p.z]; };
// ── земля
const base = (x) => { const d = Math.max(0, -22 - x); return 0.26 * (d - 8 * (1 - Math.exp(-d / 8))); };
export function S(x, z) {
  let h = base(x);
  h = lerp(h, yg(XT) - 7.5, sm((XT + 45 - x) / 35));
  h += 3 * sm((z - 18) / 40) + 26 * sm((-z - 28) / 70) * (0.6 + 0.4 * Math.sin(x * 0.03 + 1));
  h += 1.2 * vnoise(x * 0.05, 2, z * 0.05) * sm((-x - 24) / 10 + 0.3) + 0.6 * sm((Math.abs(z) - 10) / 20) * vnoise(x * 0.1, 5, z * 0.1);
  return h;
}
const SX = (x) => S(x, 0);
const TW = [0.17, 0.4, 0.62, 0.84].map((f) => Math.round(XS + (XT - XS) * f));
const hf = (k) => (t) => grip(k, t);

export const T = {
  grip: (t) => { const g = grip(0, t); return [g[0], g[1] + 0.12, g[2] - 0.35]; },
  spring: (t) => { const g = grip(0, t); return [g[0] - 0.05, g[1] + 0.32, g[2] - 0.16]; },
  roller: (t) => { const g = grip(0, t); return [g[0] - 0.2, g[1] + 0.52, g[2] + 0.16]; },
  cab: (t) => { const g = grip(0, t); return [g[0], g[1] - 1.5, g[2] + 0.15]; },
  cable0: (t) => { const x = grip(0, t)[0] + 4; return [x, yg(x), RR]; },
  cable: [-10.5, YC - 0.5, RR], wheel: [XB, YC - 0.4, -1.6], rail: [-16.5, YC + 0.62, RC + 0.16], tires: [-5.25, YC + 0.88, RC],
  door: (t) => { const g = grip(0, t); return [g[0], g[1] - 2.6, g[2] - 0.78]; },
  aGrip: (t) => { const g = grip(KA, t); return [g[0], g[1] + 0.12, g[2] + 0.35]; },
  sensor: [-16.8, YC + 0.5, -2.0], station: [-3, 9.2, 7], line: [TW[1], yg(TW[1]) - 2, 0], tower: [TW[0], yg(TW[0]) - 4, 0],
};
// камеры: функции глобального t (едут с кабиной); оффсеты в мировых осях
const fol = (k, f) => (t) => { const g = grip(k, t); return f(g[0], g[1], g[2]); };
export const CAMS = {
  hook: fol(0, (x, y, z) => ({pos: [x + 5.5, y - 1.2, z + 7.5], look: [x - 0.6, y - 1.7, z], fov: 40})),
  hook2: fol(0, (x, y, z) => ({pos: [x - 11, y + 4, z + 10], look: [x + 5, y - 3, z - 1], fov: 40})),
  grip: fol(0, (x, y, z) => ({pos: [x + 1.4, y + 1.15, z - 2.1], look: [x - 0.1, y - 0.05, z - 0.2], fov: 40})),
  up: fol(0, (x, y, z) => ({pos: [x + 1.4, y + 1.9, z - 1.6], look: [x - 0.1, y - 0.2, z - 0.2], fov: 40})),
  gripW: fol(0, (x, y, z) => ({pos: [x + 2.4, y + 0.9, z - 3.0], look: [x - 0.3, y - 0.5, z - 0.1], fov: 40})),
  station: fol(0, (x, y, z) => ({pos: [x - 5, y + 3.3, z - 3.2], look: [x + 2.5, y - 2, z - 0.3], fov: 40})),
  tires: fol(0, (x, y, z) => ({pos: [x - 3, y + 0.3, z - 2.6], look: [x + 0.5, y + 0.3, z], fov: 40})),
  door: fol(0, (x, y, z) => ({pos: [x + 2.0, y - 1.0, z - 4.4], look: [x, y - 2.5, z - 0.9], fov: 52})),
  exit: {pos: [-9, 5.9, -0.3], look: [-3.5, 4.8, -RC], fov: 40},
  att: fol(KA, (x, y, z) => ({pos: [x + 1.7, y + 1.2, z + 2.1], look: [x - 0.1, y - 0.05, z + 0.2], fov: 40})),
  attW: fol(KA, (x, y, z) => ({pos: [x + 4, y + 0.9, z + 3.4], look: [x - 1, y - 1.2, z], fov: 40})),
  away: fol(KA, (x, y, z) => ({pos: [x + 10, y + 3.5, z + 12], look: [x - 4, y - 1.6, z], fov: 40})),
  wide: {pos: [40, 26, 72], look: [-70, 22, -6], fov: 40},
  cover: {pos: [-3, 7.5, 17], look: [-3, 4.4, 0], fov: 40},
};
export const INFO = {XT, KA, DT, Ttot: LP.Ttot};

export function build(scene, sky) {
  const K = makeKit(scene, {snow: '#f4f7fb', snowShade: '#dfe6f0', hillFar: '#b9c6da', rockC: '#7c8190', trunk: '#6b4a34', leafDark: '#2f5a46',
    conc: '#c9c2b6', concD: '#9d978c', woodC: '#8a5a38', roofC: '#a8423a', steel: '#5d6672', steelD: '#3b4049', cable: '#2b2e34', railC: '#6d7682',
    tire: '#25272b', hub: '#c9ced6', cabR: '#c8402f', cabA: '#2f7f86', cabIn: '#e6d3ad', seat: '#3e4a5a', glassC: '#9fc3dc', spring: '#f0c030',
    jaw: '#454b55', lever: '#e07a2a', sensorC: '#f2c230', lampG: '#4fe07a', lampOff: '#3a4a40', lineY: '#f0c030', skiA: '#d8463a', skiB: '#3a6fd8', lampW: '#ffe9b8'});
  const {add, box, cyl, blob, fir, cloud} = K;
  if (scene.fog) { scene.fog.near = 110; scene.fog.far = 520; }
  // ── земля одной сеткой
  { const X0 = -330, X1 = 90, Z0 = 90, Z1 = -200, st = 2.5, nx = Math.round((X1 - X0) / st), nz = Math.round((Z0 - Z1) / st), P = [], I = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X0 + i * st, z = Z0 - j * st; P.push(x, S(x, z) + (i && j && i < nx && j < nz ? (hash3(i, j, 3) - 0.5) * 0.25 : 0), z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); add(g, 'snow', 0, 0, 0, {cast: false}); }
  // дальние горы
  { const r = rnd(5); for (let i = 0; i < 14; i++) { const x = lerp(-420, 140, i / 13) + (r() - 0.5) * 30, z = -230 - r() * 90, h = 70 + r() * 110, w = 60 + r() * 60;
    add(new THREE.ConeGeometry(w, h, 7, 1), i % 2 ? 'hillFar' : 'snowShade', x, h / 2 - 5, z, {cast: false, recv: false, rot: [0, r() * 3, 0]}); } }
  // ели (вне коридора линии и станции)
  { const r = rnd(11); let n = 0; for (let i = 0; i < 1500 && n < 170; i++) { const x = lerp(-320, 80, r()), z = lerp(-120, 80, r());
      if ((z > -15 && z < (x < -24 ? 26 : 15)) || (x > -40 && x < 30 && Math.abs(z) < 30)) continue; fir(x, S(x, z) - 0.2, z, 1.4 + r() * 1.6, true); n++; } }
  [cloud(sky, -60, 120, -260, 9, 51), cloud(sky, 30, 110, -240, 7, 52), cloud(sky, -160, 130, -280, 10, 53), cloud(sky, 90, 125, -300, 8, 54)];

  // ── нижняя станция
  box(31, 1.95, 12.6, 'conc', -5, 0.975, 0, {r: 0.05});
  for (const s of [-1, 1]) box(23, 0.06, 0.25, 'lineY', -2.5, 1.98, s * 1.6, {r: 0.01, cast: false});
  for (const x of [-19.5, -9, 1, 9.5]) for (const s of [-1, 1]) box(0.5, 7.7, 0.5, 'steel', x, 1.95 + 3.85, s * 6.3, {r: 0.04});
  box(33, 0.5, 14.6, 'roofC', -5, 9.85, 0, {r: 0.08}); box(32.6, 0.35, 14.2, 'snow', -5, 10.27, 0, {r: 0.12, cast: false});
  box(33.2, 0.7, 0.3, 'woodC', -5, 9.45, 7.4, {r: 0.04});
  for (const x of [-15, -5, 5]) box(1.6, 0.08, 0.5, 'lampW', x, 9.54, 0, {cast: false, mat: {emissive: true, ei: 0.9, win: true}});
  // задняя стена с окнами
  box(31, 2.0, 0.3, 'woodC', -5, 2.95, -6.8, {r: 0.03}); box(31, 0.4, 0.3, 'woodC', -5, 9.4, -6.8, {r: 0.03});
  for (let i = 0; i < 6; i++) box(4.6, 5.2, 0.12, 'glassC', -17.5 + i * 5, 6.55, -6.8, {cast: false});
  for (let i = 0; i <= 6; i++) box(0.25, 5.4, 0.36, 'woodC', -20 + i * 5, 6.55, -6.8, {r: 0.03});
  // лестница к платформе, лыжи, скамейка, сугробы
  for (let i = 0; i < 6; i++) box(3, 0.32, 0.45, 'concD', -12, 0.16 + i * 0.325, 6.3 + 0.225 + (5 - i) * 0.45, {r: 0.02});
  box(4, 0.12, 0.12, 'steel', -5, 1.2, 8.4, {r: 0.02}); for (const x of [-6.8, -3.2]) box(0.12, 1.2, 0.12, 'steel', x, 0.6, 8.4, {r: 0.02});
  { const r = rnd(9); for (let i = 0; i < 9; i++) { const m = box(0.09, 1.75, 0.03, i % 2 ? 'skiA' : 'skiB', -6.5 + i * 0.38, 0.9, 8.3 + (i % 2) * 0.06, {r: 0.02}); m.rotation.x = -0.18; } }
  box(2.2, 0.12, 0.5, 'woodC', 3, 0.5, 9.2, {r: 0.03}); for (const x of [2.1, 3.9]) box(0.1, 0.45, 0.4, 'steel', x, 0.22, 9.2, {r: 0.02});
  { const r = rnd(3); for (let i = 0; i < 12; i++) { const x = lerp(-24, 14, r()), z = (r() > 0.5 ? 1 : -1) * lerp(7.6, 12, r()); add(blob(0.8 + r() * 0.8, 30 + i, 0.2, 1.3, 1.5, 0.5, 1.2), 'snow', x, S(x, z) + 0.05, z, {cast: false}); } }

  // ── трос (одна замкнутая труба)
  { const pts = [];
    for (let x = XT; x < XB; x += 1) pts.push(new THREE.Vector3(x, yg(x) - drop(x), RR));
    for (let i = 0; i <= 16; i++) { const a = Math.PI / 2 - i / 16 * Math.PI; pts.push(new THREE.Vector3(XB + RR * Math.cos(a), YC - 0.5, RR * Math.sin(a))); }
    for (let x = XB - 1; x > XT; x -= 1) pts.push(new THREE.Vector3(x, yg(x) - drop(x), -RR));
    for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 - i / 16 * Math.PI; pts.push(new THREE.Vector3(XT + RR * Math.cos(a), yg(XT), RR * Math.sin(a))); }
    const c = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.3); add(new THREE.TubeGeometry(c, pts.length * 2, 0.04, 6, true), 'cable', 0, 0, 0, {cast: false}); }
  // колесо-шкив под крышей (горизонтальное), привод сверху
  const wheel = new THREE.Group(); wheel.position.set(XB, YC - 0.5, 0); scene.add(wheel);
  add(new THREE.TorusGeometry(RR + 0.02, 0.12, 6, 48), 'steel', 0, 0, 0, {parent: wheel, rot: [Math.PI / 2, 0, 0]});
  for (let i = 0; i < 6; i++) { const m = box(RR * 2, 0.14, 0.14, 'steelD', 0, 0, 0, {parent: wheel, r: 0.02}); m.rotation.y = i * Math.PI / 6; }
  add(new THREE.TorusGeometry(0.9, 0.08, 6, 24), 'spring', 0, 0.02, 0, {parent: wheel, rot: [Math.PI / 2, 0, 0]});
  cyl(0.3, 0.3, 4.2, 'steelD', XB, YC + 1.55, 0, {seg: 12}); box(1.8, 1.0, 1.4, 'cabA', XB, YC + 2.6, 0, {r: 0.08}); cyl(0.45, 0.45, 1.3, 'steel', XB + 1.4, YC + 2.6, 0, {seg: 14, rot: [0, 0, Math.PI / 2]});
  // рельс, стойки, балки с шинами (вход и выход), шина-отжим для ролика
  { const P = []; for (let x = -17.4; x < XB; x += 0.5) P.push([x, YC - 0.16 - (x < -16.4 ? (-16.4 - x) * 0.2 : 0), RC]);
    for (let i = 0; i <= 16; i++) { const a = Math.PI / 2 - i / 16 * Math.PI; P.push([XB + RC * Math.cos(a), YC - 0.16, RC * Math.sin(a)]); }
    for (let x = XB - 0.5; x >= -17.4; x -= 0.5) P.push([x, YC - 0.16 - (x < -16.4 ? (-16.4 - x) * 0.2 : 0), -RC]);
    const c = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p))); add(new THREE.TubeGeometry(c, 240, 0.06, 6), 'railC', 0, 0, 0, {}); }
  for (const sgn of [-1, 1]) {
    for (const x of [-12.5, -9, -6, -3, 0, 3, 5.5]) { box(0.08, 0.08, 0.66, 'steelD', x, YC - 0.16, sgn * (RC - 0.39), {r: 0.01}); box(0.1, 1.25, 0.1, 'steelD', x, YC + 0.45, sgn * (RC - 0.7), {r: 0.01}); }
    box(23.5, 0.16, 1.0, 'steel', -5.75, YC + 1.1, sgn * (RC - 0.2), {r: 0.02});
    // шина-отжим: скос −17,3…−16 (ролик уходит вниз, рычаг поворачивается), дальше ровно до −13,5
    box(2.5, 0.08, 0.12, 'lever', -14.75, YC + 0.46, sgn * (RC + 0.16), {r: 0.02}); { const m = box(1.34, 0.08, 0.12, 'lever', -16.65, YC + 0.61, sgn * (RC + 0.16), {r: 0.02}); m.rotation.z = -0.226; }
    for (const x of [-16.2, -14]) box(0.1, 0.62, 0.1, 'steelD', x, YC + 0.71 + (x < -16 ? 0.1 : 0), sgn * (RC + 0.16), {r: 0.01});
  }
  const tires = []; for (const sgn of [-1, 1]) for (let x = -12; x <= 5.5; x += 0.75) {
    const g = new THREE.Group(); g.position.set(x, YC + 0.58, sgn * RC); scene.add(g);
    cyl(0.28, 0.28, 0.2, 'tire', 0, 0, 0, {parent: g, seg: 14, rot: [Math.PI / 2, 0, 0]}); box(0.3, 0.06, 0.22, 'hub', 0, 0, 0, {parent: g, r: 0.01, cast: false});
    box(0.06, 0.4, 0.06, 'steelD', 0, 0.28, 0, {parent: undefined, r: 0.01}).position.set(x, YC + 0.82, sgn * (RC - 0.14));
    tires.push({g, x, sgn}); }
  // датчик силы зажима на выходе
  box(0.5, 0.22, 0.3, 'sensorC', -16.8, YC + 0.42, -2.0, {r: 0.04}); box(0.08, 4.0, 0.08, 'steelD', -16.8, YC + 2.5, -2.0, {r: 0.01});
  const lampG = box(0.14, 0.08, 0.1, 'lampG', -16.65, YC + 0.57, -1.92, {cast: false, mat: {emissive: true, ei: 1.4}});
  const lampO = box(0.14, 0.08, 0.1, 'lampOff', -16.65, YC + 0.565, -1.92, {cast: false});
  // ── опоры линии
  for (const x of TW) { const y0 = SX(x), yt = yg(x) - 0.75, h = yt - y0;
    add(new THREE.CylinderGeometry(0.45, 0.8, h, 6), 'steel', x, y0 + h / 2, 0, {});
    box(0.5, 0.5, 5.4, 'steel', x, yt, 0, {r: 0.05}); box(1.2, 0.3, 1.2, 'concD', x, y0 + 0.1, 0, {r: 0.05});
    for (const s of [-1, 1]) { const yc = yg(x); box(1.7, 0.1, 0.1, 'steelD', x, yc - 0.38, s * (RR - 0.14), {r: 0.02}); box(0.1, 0.33, 0.1, 'steelD', x, yc - 0.58, s * (RR - 0.14), {r: 0.02});
      for (const dx of [-0.55, 0, 0.55]) cyl(0.2, 0.2, 0.1, 'jaw', x + dx, yc - 0.04 - 0.2 - 0.01 + dx * dx * 0.0, s * RR, {seg: 12, rot: [Math.PI / 2, 0, 0]}); } }
  // верхняя станция (прячет разворот)
  { const y0 = SX(XT), yt = yg(XT); box(12, yt - y0 + 3, 11, 'woodC', XT - 1.5, (yt + y0 + 3) / 2, 0, {r: 0.1}); box(13.5, 0.6, 12.5, 'roofC', XT - 1.5, yt + 3.3, 0, {r: 0.1}); box(13, 0.4, 12, 'snow', XT - 1.5, yt + 3.75, 0, {r: 0.15, cast: false}); }

  // ── кабины
  const cabs = [];
  for (let k = 0; k < N; k++) {
    const hero = k === 0, hull = hero ? 'cabR' : 'cabA';
    const g = new THREE.Group(); scene.add(g);
    // каретка зажима (локально: x — ход, +z — наружу, 0 — точка на высоте троса)
    box(1.0, 0.26, 0.36, 'steel', 0, 0.12, -0.02, {parent: g, r: 0.04});
    box(1.0, 0.04, 0.18, 'steelD', 0, 0.27, 0, {parent: g, r: 0.01});
    for (const dx of [-0.36, 0.36]) cyl(0.07, 0.07, 0.1, 'jaw', dx, -0.06, 0, {parent: g, seg: 10, rot: [Math.PI / 2, 0, 0]});
    box(0.5, 0.12, 0.08, 'jaw', 0, 0.02, -0.31, {parent: g, r: 0.02}); // неподвижная губка снаружи троса
    const jaw = new THREE.Group(); jaw.position.set(0, 0.12, -0.27); g.add(jaw); box(0.5, 0.07, 0.2, 'hub', 0, -0.03, -0.12, {parent: jaw, r: 0.02});
    const spring = cyl(0.06, 0.06, 0.55, 'spring', 0.05, 0.3, -0.16, {parent: g, seg: 10, rot: [0, 0, Math.PI / 2]});
    const lever = new THREE.Group(); lever.position.set(0.25, 0.26, 0.16); g.add(lever);
    box(0.06, 0.34, 0.05, 'lever', -0.12, 0.15, 0, {parent: lever, r: 0.01, rot: [0, 0, 0.7]}); cyl(0.07, 0.07, 0.06, 'hub', -0.24, 0.27, 0, {parent: lever, seg: 10, rot: [Math.PI / 2, 0, 0]});
    cyl(0.04, 0.04, 1.3, 'steelD', 0, -0.65, 0.16, {parent: g, seg: 6});
    // кабина
    const c = new THREE.Group(); c.position.set(0, -2.3, 0.16); c.rotation.y = Math.PI; g.add(c); // двери внутрь, к центральной платформе
    box(2.0, 0.12, 1.7, hull, 0, -0.98, 0, {parent: c, r: 0.05});
    box(2.1, 0.26, 1.8, hull, 0, 1.0, 0, {parent: c, r: 0.12});
    for (const s of [-1, 1]) { box(0.08, 1.9, 1.7, hull, s * 0.97, 0, 0, {parent: c, r: 0.03}); box(0.12, 0.8, 1.3, 'glassC', s * 0.97, 0.4, 0, {parent: c, cast: false}); }
    box(2.0, 1.9, 0.08, hull, 0, 0, -0.81, {parent: c, r: 0.03}); box(1.6, 0.8, 0.12, 'glassC', 0, 0.4, -0.81, {parent: c, cast: false});
    for (const s of [-1, 1]) box(0.32, 1.9, 0.08, hull, s * 0.82, 0, 0.81, {parent: c, r: 0.03});
    box(1.4, 0.3, 0.08, hull, 0, 0.78, 0.81, {parent: c, r: 0.02});
    box(1.9, 1.8, 0.04, 'cabIn', 0, 0, -0.75, {parent: c, cast: false}); box(1.6, 0.14, 0.45, 'seat', 0, -0.55, -0.48, {parent: c, r: 0.03});
    const doors = []; for (const s of [-1, 1]) { const d = new THREE.Group(); c.add(d); box(0.7, 1.58, 0.05, hull, 0, -0.1, 0, {parent: d, r: 0.02}); box(0.5, 0.6, 0.07, 'glassC', 0, 0.3, 0, {parent: d, cast: false}); d.position.set(s * 0.35, 0, 0.88); doors.push({d, s}); }
    cabs.push({g, jaw, spring, lever, doors});
  }
  const animate = (q) => {
    const t = q.t, tau = clock(t);
    wheel.rotation.y = -V * tau / RR;
    cabs.forEach((cb, k) => {
      const p = LP.at(LP.sOfT(tau + C0 - k * DT)), y = ygP(p);
      cb.g.position.set(p.x, y, p.z); cb.g.rotation.y = p.yaw;
      // наклон на линии (подвес висит вертикально — каретку не наклоняем)
      const st = p.seg === 2 ? 1 : p.seg === 4 ? 0 : 1;
      const xx = p.seg === 2 ? XB : p.x;
      const lev = p.seg === 4 ? 0 : sm((xx + 17) / 1), spr = p.seg === 4 ? 0 : sm((xx + 16) / 1), jw = p.seg === 4 ? 0 : sm((xx + 15) / 1);
      cb.lever.rotation.z = 0.55 * lev; cb.spring.scale.y = 1 - 0.3 * spr; cb.spring.position.x = 0.05 - 0.08 * spr; cb.jaw.rotation.x = 0.9 * jw * st;
      const door = p.seg === 1 ? sm(p.x - 3) : p.seg === 2 ? 1 : p.seg === 3 ? sm(p.x - 0.2) : 0;
      cb.doors.forEach(({d, s}) => (d.position.x = s * (0.35 + 0.6 * door)));
    });
    for (const tr of tires) tr.g.rotation.z = -tr.sgn * vx(tr.x) * tau / 0.28 * (tr.sgn > 0 ? 1 : 1);
    let on = false; for (let k = 0; k < N; k++) { const p = LP.at(LP.sOfT(tau + C0 - k * DT)); if (p.seg === 3 && Math.abs(p.x + 16.8) < 0.6) on = true; }
    lampG.visible = on; lampO.visible = !on;
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
