// @ts-nocheck
// Мир «Как устроены американские горки» (05.12, «Энциклопедия!»): парк аттракционов на закате (1 ед. = 1 м).
// Трасса — плоский профиль в плоскости z=0 вдоль +x: цепной подъём 45° на 40 м → спуск → два горба → магнитный тормоз → станция.
// Рельсы-трубы z=±0.55, хребет под ними; поезд из 4 вагонов едет по ГЛОБАЛЬНОМУ времени: на подъёме — цепь (с «обрывом»
// и откатом до зуба), дальше — интеграл силы тяжести, на тормозном участке — торможение ∝ скорости, у станции — колодки.
// Под каждым вагоном: крюк-собачка над зубчатой рейкой (только на подъёме), медное ребро (между магнитами),
// колёсные узлы: сверху, сбоку, снизу рельса. Структура как avsezd.ts. q: t, hlC (цепь), brk (цепь «порвалась» — красная),
// hlP (крюк), hlW (колёса), hlF (ребро), hlE (первый и последний вагон), tape (лента 40 м).
import * as THREE from 'three';
import {makeKit, ground, rnd, sm, lerp, vnoise} from '../kit';

export const NEAR = 0.3;
const PTS = [[-118, 3], [-96, 3], [-84, 3.4], [-78, 5.2], [-38, 40.2], [-33.5, 42.6], [-29, 42.6], [-25, 40], [-6, 6.2], [0, 3], [6, 3.4], [12, 6.5],
  [27, 25.5], [32, 27.6], [37, 25.5], [52, 6], [58, 3.2], [64, 3.4], [70, 6], [81, 16.4], [86, 17.6], [91, 16.2], [102, 5.6], [109, 3.6], [116, 4.6], [126, 11.2], [131, 12.2], [136, 11.2], [146, 4.4], [154, 3.4], [162, 3.4], [300, 3.4]];
const CURVE = new THREE.CatmullRomCurve3(PTS.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal');
CURVE.arcLengthDivisions = 6000;
const LEN = CURVE.getLength();
// таблица: s → x, y, угол (равномерно по длине)
const NS = 6000, TX = new Float32Array(NS + 1), TY = new Float32Array(NS + 1), TA = new Float32Array(NS + 1);
for (let i = 0; i <= NS; i++) { const u = i / NS, p = CURVE.getPointAt(u), d = CURVE.getTangentAt(u); TX[i] = p.x; TY[i] = p.y; TA[i] = Math.atan2(d.y, d.x); }
const look1 = (A, s) => { const f = Math.min(NS, Math.max(0, s / LEN * NS)), i = Math.min(NS - 1, Math.floor(f)), k = f - i; return A[i] + (A[i + 1] - A[i]) * k; };
export const tx = (s) => look1(TX, s), ty = (s) => look1(TY, s), ta = (s) => look1(TA, s);
const sOfX = (x) => { let a = 0, b = LEN; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (tx(m) < x) a = m; else b = m; } return (a + b) / 2; };

// ── поезд: 4 вагона через 2,75 м; s — передний вагон
const CAR = 2.75, NCAR = 4, HALF = CAR * (NCAR - 1) / 2;
const S_CREST = sOfX(-31.2), S_LIFT0 = sOfX(-80), S_LIFT1 = sOfX(-35.5);
const VC = 1.8, DR = 0.16, PITCH = 0.25;
const herm = (k, t) => { if (t <= k[0][0]) return k[0][1] + k[0][2] * (t - k[0][0]); for (let i = 0; i < k.length - 1; i++) { const [t0, x0, v0] = k[i], [t1, x1, v1] = k[i + 1]; if (t <= t1) { const T = t1 - t0, u = (t - t0) / T, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * x0 + (u3 - 2 * u2 + u) * T * v0 + (-2 * u3 + 3 * u2) * x1 + (u3 - u2) * T * v1; } } const L = k[k.length - 1]; return L[1] + L[2] * (t - L[0]); };
const T_STOP = 21.85, T_ROLL = 22.95, T_GO = 26.0, T_REL = 28.0;
const S_REL = S_CREST + HALF + 0.4; // отпускает, когда середина поезда на вершине
const S0 = S_REL - VC * (T_STOP + (T_REL - T_GO - 1.0)) - 0.6 + DR - 0.9;
const sA = S0 + VC * T_STOP, sH = sA + 0.6;
const LIFT = [[T_STOP, sA, VC], [T_STOP + 0.6, sH, 0], [T_ROLL, sH, 0], [T_ROLL + 0.3, sH - DR, 0], [T_GO, sH - DR, 0], [T_GO + 1.0, sH - DR + 0.9, VC]];
const liftS = (t) => (t < T_STOP ? S0 + VC * t : herm(LIFT, t));
// фаза зубьев: в точке остановки крюк (сзади середины вагона) стоит у самого зуба после отката
const PAWL = 0.3; // крюк по длине вагона (лок. x)
const TIP = -0.127; // кончик крюка отстаёт от оси на 0,21 м
const PH = sH - DR + PAWL + TIP - 0.012 * PITCH;
// интеграл после вершины
const G = 9.81, CD = 0.0019, ROLLF = 0.035, KB = 0.5, T_CLAMP = 55.45, T_BIN = 44.1, BRL = 22.5;
const DT = 1 / 480;
const simulate = (b0, b1) => { const R = []; let s = liftS(T_REL), v = VC, t = T_REL; const N = Math.ceil((80 - T_REL) / DT);
  for (let i = 0; i <= N; i++) { R.push(s, v); const sc = s - HALF; const dy = (ty(sc + 0.5) - ty(sc - 0.5));
    let a = -G * dy - CD * v * v - ROLLF * Math.sign(v);
    if (s > b0 && s - 2 * HALF < b1) a -= KB * v; // ребро любого вагона между магнитами
    if (t >= T_CLAMP) a = -2.2;
    v = Math.max(0, v + a * DT); s += v * DT; t += DT; }
  return R; };
const FREE = simulate(1e9, 1e9);
export const S_BRK0 = FREE[2 * Math.round((T_BIN - T_REL) / DT)], S_BRK1 = S_BRK0 + BRL;
const SIM = simulate(S_BRK0, S_BRK1);
const S_END = SIM[SIM.length - 2];
export const trainS = (t) => { if (t <= T_REL) return liftS(t); const f = (t - T_REL) / DT, i = Math.min(SIM.length / 2 - 2, Math.floor(f)), k = f - i; return SIM[2 * i] + (SIM[2 * i + 2] - SIM[2 * i]) * k; };
export const trainV = (t) => (trainS(t + 0.02) - trainS(t - 0.02)) / 0.04;
const STN = tx(S_END - HALF); // середина станции

// точка вагона k в локальных координатах (вдоль пути lx, по нормали ly, z)
const carPt = (s, lx, ly, z) => { const a = ta(s), c = Math.cos(a), sn = Math.sin(a); return [tx(s) + lx * c - ly * sn, ty(s) + lx * sn + ly * c, z]; };
const carAt = (t, k, lx, ly, z) => carPt(trainS(t) - k * CAR, lx, ly, z);
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
// камера в осях вагона (едет и наклоняется вместе с ним)
const folR = (k, lx, ly, z, off, lk = [0, 0, 0], fov = 40) => (t) => { const sk = trainS(t) - k * CAR; return {pos: carPt(sk, lx + off[0], ly + off[1], z + off[2]), look: carPt(sk, lx + lk[0], ly + lk[1], z + lk[2]), fov}; };
const fol = (k, lx, ly, z, off, lk = [0, 0, 0], fov = 40) => (t) => { const p = carAt(t, k, lx, ly, z); return {pos: add3(p, off), look: add3(p, lk), fov}; };

export const T = {
  pawl: (t) => carAt(t, 3, PAWL - 0.18, 0.06, 0.28),
  rack: (t) => carAt(t, 3, PAWL - 1.1, 0.04, 0.3),
  chain: (t) => carAt(t, 0, 3.2, -0.04, 0.0),
  wTop: (t) => carAt(t, 0, 0.8, 0.36, 0.55),
  wSide: (t) => carAt(t, 0, 0.8, 0.0, 0.84),
  wBot: (t) => carAt(t, 0, 0.8, -0.29, 0.58),
  fin: (t) => carAt(t, 1, 0, 0.32, 0.02),
  magnet: (t) => carAt(t, 1, 1.3, 0.12, 0.1),
  pad: () => carPt(S_END - CAR, 0.75, 0.2, 0.12),
  first: (t) => carAt(t, 0, 0.3, 1.5, 0),
  last: (t) => carAt(t, 3, 0.3, 1.5, 0),
  top: [-31.2, 42.6, 0],
};
export const CAMS = {
  hook: fol(0, 0, 0.6, 0, [7, 5.5, 9.5], [-2.2, -0.6, 0]),
  hookB: fol(3, PAWL, 0.2, 0.28, [0.3, 0.1, 3.5], [-0.2, 0.05, 0]),
  lift: fol(1, 0, 0, 0, [20, 2, 46], [-3, -6, 0]),
  pawl: fol(3, PAWL, 0.2, 0.28, [0.15, 0.05, 3.3], [-0.2, 0.05, 0]),
  pawl2: fol(3, PAWL, 0.2, 0.28, [0.5, 0.55, 4.3], [-0.25, 0.05, 0]),
  crest: fol(1, 0, 1, 0, [9, 3.5, 15], [-1, -2.5, 0]),
  drop: fol(0, 0, 0.8, 0, [5, 1.6, 9.5], [-2, -0.3, 0]),
  wheels: folR(0, 0.8, 0.0, 0.6, [1.2, 0.4, 3.9], [-0.35, 0.0, 0]),
  brake: fol(1, 0, 0.5, 0, [3.5, 1.4, 7.5], [-0.6, -0.4, 0]),
  fin: fol(1, 0, 0.2, 0, [0.3, 0.75, 4.6], [0, 0.05, 0]),
  station: {pos: [246.48, 6.5, 15], look: [235.98, 4.0, 0], fov: 40}, // STN + 9 / STN − 1,5 (числом — для camcheck)
  final: {pos: [244.5, 11, 21.5], look: [236.5, 4.6, 0], fov: 40},
  cover: fol(0, 0, 0.6, 0, [6.5, 3.4, 9], [-2.2, -1.2, 0]),
};

function hills2(K, role, z0, z1, hf, step) {
  const nx = Math.round(700 / step), nz = Math.round((z0 - z1) / step), P = [], I = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(-300, 400, i / nx), z = lerp(z0, z1, j / nz); P.push(x, hf(x, z), z); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  K.add(g, role, 0, 0, 0, {cast: false, recv: false});
}

const COL = {grass: '#9cb85a', path: '#e6d2a8', rail: '#2f9c9a', spine: '#2a8584', tie: '#f2ede2', leg: '#f2ede2', carR: '#d23b30', carY: '#f2b632', seat: '#25385e',
  bar: '#f2c94c', steel: '#6b7280', dark: '#33363d', wheelC: '#3a3f4a', wheelU: '#e2e4e8', copper: '#c9773e', magnet: '#5b6270', magnetS: '#b8473c', chainC: '#4a4d55',
  rackC: '#8a8f99', pad: '#c0392b', plat: '#cbb89a', roofA: '#e44d3a', roofB: '#f7efe0', fence: '#5d6b7a', leaf: '#6f9a3e', leaf2: '#8fae4a', bush: '#5f8a3a',
  hillMid: '#a9b36a', hillFar: '#a7a3c4', water: '#5aa6d6', tent: '#3f7fc4', stall: '#e8dcc4', flower: '#e85a7a', flower2: '#f4d04a'};

export function build(scene, sky) {
  const K = makeKit(scene, COL);
  const {add, box, cyl, blob, cloud, tree, M} = K;
  if (scene.fog) { scene.fog.near = 120; scene.fog.far = 520; }
  const S = (x, z) => 0.25 * vnoise(x * 0.05, 1, z * 0.05) + 6 * sm((-z - 60) / 60) * (0.5 + 0.5 * Math.sin(x * 0.03));
  ground(K, (x, z) => S(x, z + 60), 'grass', -260, 380, -200, 1.6).position.z = 60;
  hills2(K, 'hillMid', -139, -230, (x, z) => 6 + 20 * sm((-z - 140) / 60) * (0.5 + 0.5 * Math.sin(x * 0.025 + 0.4)) + 3 * vnoise(x * 0.05, 1, z * 0.05), 5);
  hills2(K, 'hillFar', -228, -420, (x, z) => 24 + 55 * sm((-z - 230) / 120) * (0.5 + 0.5 * Math.sin(x * 0.018 + 2.2)) + 6 * vnoise(x * 0.03, 3, z * 0.03), 9);

  // ── путь: рельсы, хребет, шпалы, опоры
  const tubeAlong = (s0, s1, ly, z, r, role, o = {}) => { const pts = []; const n = Math.max(8, Math.round((s1 - s0) / (o.step ?? 0.6)));
    for (let i = 0; i <= n; i++) { const s = lerp(s0, s1, i / n); pts.push(new THREE.Vector3(...carPt(s, 0, ly, z))); }
    const c = new THREE.CatmullRomCurve3(pts); return add(new THREE.TubeGeometry(c, n * 2, r, o.rs ?? 8), role, 0, 0, 0, {cast: o.cast ?? true, mat: o.mat}); };
  const SA = 0.5, SB = LEN - 1;
  tubeAlong(SA, SB, 0, 0.55, 0.08, 'rail'); tubeAlong(SA, SB, 0, -0.55, 0.08, 'rail');
  tubeAlong(SA, SB, -0.66, 0, 0.21, 'spine', {step: 0.8});
  // шпалы: две диагонали от рельса к хребту (InstancedMesh)
  { const L = Math.hypot(0.47 - 0.08, 0.6 - 0.04), ang = Math.atan2(-(0.6 - 0.04), -(0.47 - 0.08)); const g = new THREE.BoxGeometry(L, 0.07, 0.07);
    const list = []; for (let s = SA + 0.6; s < SB; s += 1.4) list.push(s);
    const m = new THREE.InstancedMesh(g, M('tie'), list.length * 2); m.castShadow = true; m.receiveShadow = true; const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), Sc = new THREE.Vector3(1, 1, 1);
    let i = 0; for (const s of list) for (const side of [-1, 1]) { const a = ta(s); const mid = carPt(s, 0, -0.32, side * 0.275);
      // диагональ в плоскости (нормаль, z): от (ly=-0.04, z=±0.47) к (ly=-0.6, z=±0.08)
      const c = Math.cos(a), sn = Math.sin(a), dl = [0, -0.56, -side * 0.39], n = Math.hypot(0.56, 0.39);
      const xa = new THREE.Vector3(-dl[1] * sn / n, dl[1] * c / n, dl[2] / n), ya = new THREE.Vector3(c, sn, 0), za = new THREE.Vector3().crossVectors(xa, ya);
      M4.makeBasis(xa, ya, za); M4.setPosition(...mid); m.setMatrixAt(i++, M4); }
    m.instanceMatrix.needsUpdate = true; scene.add(m); }
  // опоры: пара ног от земли к хребту, на высоких — распорки
  { const r = rnd(3); for (let x = -94; x < 230; x += 5) { const s = sOfX(x), p = carPt(s, 0, -0.85, 0); const h = p[1]; if (h < 1.6) { cyl(0.12, 0.14, h, 'leg', p[0], h / 2, 0, {seg: 8}); continue; }
      const spread = Math.min(3.2, 0.6 + h * 0.07);
      for (const sd of [-1, 1]) { const a = new THREE.Vector3(p[0], 0, sd * spread), b = new THREE.Vector3(p[0], h, sd * 0.12); const L = a.distanceTo(b); const m = cyl(0.15, 0.17, L, 'leg', (a.x + b.x) / 2, L / 2 * (b.y - a.y) / L, (a.z + b.z) / 2, {seg: 8});
        m.position.y = (a.y + b.y) / 2; m.rotation.x = -sd * Math.atan2(spread - 0.12, h); box(0.6, 0.15, 0.6, 'path', p[0], 0.05, sd * spread, {r: 0.03}); }
      for (let y = 7; y < h - 2; y += 7) { const w = (spread - 0.12) * (1 - y / h) + 0.12; cyl(0.07, 0.07, 2 * w, 'leg', p[0], y, 0, {rot: [Math.PI / 2, 0, 0], seg: 6, cast: false}); }
      cyl(0.08, 0.08, 0.7, 'leg', p[0], h - 0.1, 0, {seg: 6}); } }
  // мостки с перилами вдоль подъёма (сзади, z = −1.2)
  tubeAlong(S_LIFT0 + 2, S_LIFT1, 0.9, -1.35, 0.035, 'leg', {cast: false});
  tubeAlong(S_LIFT0 + 2, S_LIFT1, -0.2, -1.1, 0.25, 'steel', {rs: 4, cast: false, step: 0.8});

  // ── цепь (жёлоб + звенья) и зубчатая рейка на подъёме
  tubeAlong(S_LIFT0, S_LIFT1, -0.12, 0, 0.09, 'dark', {rs: 6, step: 0.8});
  const chainM = new THREE.MeshStandardMaterial({color: '#4a4d55', roughness: 0.5, metalness: 0.3, flatShading: true, emissive: new THREE.Color('#000000')});
  const NL = Math.floor((S_LIFT1 - S_LIFT0) / 0.2), links = new THREE.InstancedMesh(new THREE.BoxGeometry(0.15, 0.06, 0.1), chainM, NL); links.frustumCulled = false; scene.add(links);
  const rackM = new THREE.MeshStandardMaterial({color: '#8a8f99', roughness: 0.6, metalness: 0.3, flatShading: true, emissive: new THREE.Color('#000000')});
  { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(PITCH * 0.92, 0); sh.lineTo(PITCH * 0.92, 0.07); sh.closePath(); // пила: подъём по ходу, отвесная грань сзади
    const g = new THREE.ExtrudeGeometry(sh, {depth: 0.05, bevelEnabled: false}); g.translate(-PITCH * 0.92, 0, -0.025);
    const list = []; for (let s = S_LIFT0 + 2; s < S_LIFT1 - 0.3; s += PITCH) list.push(s + ((PH - s) % PITCH + PITCH) % PITCH);
    const m = new THREE.InstancedMesh(g, rackM, list.length); m.castShadow = false; const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(1, 1, 1);
    list.forEach((s, i) => { V.set(...carPt(s, 0, 0.14, 0.3)); Q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), ta(s)); M4.compose(V, Q, Sc); m.setMatrixAt(i, M4); }); m.instanceMatrix.needsUpdate = true; scene.add(m);
    tubeAlong(S_LIFT0 + 2, S_LIFT1 - 0.3, 0.11, 0.3, 0.035, 'rackC', {rs: 4, cast: false});
    for (let s = S_LIFT0 + 2.6; s < S_LIFT1 - 0.4; s += 1.4) { const m = box(0.06, 0.2, 0.06, 'rackC', ...carPt(s, 0, 0.0, 0.3), {r: 0.01, cast: false}); m.rotation.z = ta(s); } }
  // ── магниты тормозного участка: два ряда блоков вдоль оси, балка под ними
  { const list = []; for (let s = S_BRK0; s < S_BRK1; s += 0.5) if (((s - S_BRK0) % 14) < 11) list.push(s);
    const g = new THREE.BoxGeometry(0.42, 0.22, 0.07); const mm = new THREE.InstancedMesh(g, M('magnet'), list.length * 2); const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(1, 1, 1);
    let i = 0; for (const s of list) for (const sd of [-1, 1]) { V.set(...carPt(s, 0, 0.11, sd * 0.075)); Q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), ta(s)); M4.compose(V, Q, Sc); mm.setMatrixAt(i++, M4); }
    mm.instanceMatrix.needsUpdate = true; mm.castShadow = true; scene.add(mm);
    for (let s0 = S_BRK0; s0 < S_BRK1; s0 += 14) tubeAlong(s0 - 0.3, Math.min(S_BRK1, s0 + 11), -0.06, 0, 0.06, 'magnetS', {rs: 4, cast: false}); }
  // колодки у станции: пары на месте рёбер остановленного поезда
  const pads = []; for (let k = 0; k < NCAR; k++) for (const sd of [-1, 1]) { const s = S_END - k * CAR; const m = box(0.9, 0.2, 0.06, 'pad', 0, 0, 0, {r: 0.02}); const p = carPt(s, 0, 0.2, 0); m.position.set(p[0], p[1], 0); m.rotation.z = ta(s); pads.push({m, sd});
    box(0.3, 0.3, 0.12, 'steel', ...carPt(s, 0, 0.0, sd * 0.32), {r: 0.02}); }

  // ── станция: платформа сзади, навес, ограждение очереди
  { const x0 = STN - 9, x1 = STN + 9, y = 3.2; box(x1 - x0, y, 3.2, 'plat', STN, y / 2, -2.75, {r: 0.05}); box(x1 - x0, 0.6, 1.0, 'plat', STN, 2.2, 1.8, {r: 0.05});
    for (let x = x0 + 0.5; x <= x1; x += 4.25) for (const z of [-4.1, 2.1]) cyl(0.12, 0.12, 6.4, 'leg', x, 3.2, z, {seg: 8});
    for (let i = 0; i < 9; i++) box((x1 - x0 + 1) / 9, 0.12, 7.2, i % 2 ? 'roofB' : 'roofA', x0 - 0.5 + (i + 0.5) * (x1 - x0 + 1) / 9, 6.45 + 0.25 * Math.sin(i * Math.PI) , -1.0, {r: 0.02});
    for (let x = x0 + 1; x < x1; x += 1.5) cyl(0.03, 0.03, 0.9, 'fence', x, y + 0.45, -4.0, {seg: 5, cast: false});
    { const m = cyl(0.03, 0.03, x1 - x0 - 2, 'fence', STN, y + 0.9, -4.0, {seg: 5, rot: [0, 0, Math.PI / 2], cast: false}); }
    // вывеска
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#25385e'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#f2c94c'; g.font = 'bold 74px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CYCLONE', 256, 68);
    const tx2 = new THREE.CanvasTexture(c); tx2.colorSpace = THREE.SRGBColorSpace; add(new THREE.PlaneGeometry(4.8, 1.2), 'x', STN, 7.4, 2.75, {material: new THREE.MeshBasicMaterial({map: tx2}), cast: false}); box(5.0, 1.4, 0.1, 'seat', STN, 7.4, 2.68, {r: 0.02}); }
  // будка у основания подъёма
  box(4, 3, 3, 'stall', -86, 1.5, -4.6, {r: 0.06}); box(4.6, 0.3, 3.6, 'roofA', -86, 3.15, -4.6, {r: 0.04});

  // ── парк: дорожки, клумбы, ларьки с полосатыми навесами, карусель, колесо обозрения, деревья, пруд
  const path = (x0, z0, x1, z1, w) => { const L = Math.hypot(x1 - x0, z1 - z0); const m = box(L, 0.1, w, 'path', (x0 + x1) / 2, 0.3, (z0 + z1) / 2, {r: 0.02, cast: false}); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); };
  path(-200, 9, 300, 9, 4); path(-60, 9, -60, -30, 3); path(60, 9, 60, -40, 3); path(STN, 9, STN, 3, 3);
  const stall = (x, z, c) => { box(3, 2.2, 2.4, 'stall', x, 1.1, z, {r: 0.05}); for (let i = 0; i < 6; i++) box(0.52, 0.1, 2.9, i % 2 ? 'roofB' : c, x - 1.3 + i * 0.52, 2.45, z + 0.2, {r: 0.02, rot: [0.25, 0, 0]}); };
  stall(-48, 14, 'roofA'); stall(-30, 14.5, 'tent'); stall(18, 14, 'roofA'); stall(44, 14.5, 'tent'); stall(150, 14, 'roofA');
  { const x = -12, z = -34; cyl(6, 6, 0.5, 'plat', x, 0.25, z, {seg: 16}); cyl(0.4, 0.4, 5, 'bar', x, 2.8, z, {seg: 8}); add(new THREE.ConeGeometry(6.6, 3, 16), 'roofA', x, 6.6, z);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; box(0.4, 1, 0.2, i % 2 ? 'roofB' : 'tent', x + 5.4 * Math.cos(a), 1.2, z + 5.4 * Math.sin(a), {r: 0.05}); } }
  const wheelG = new THREE.Group(); wheelG.position.set(140, 22, -70); scene.add(wheelG);
  add(new THREE.TorusGeometry(19, 0.35, 6, 48), 'leg', 0, 0, 0, {parent: wheelG, cast: false});
  for (let i = 0; i < 12; i++) { const m = box(38, 0.18, 0.18, 'leg', 0, 0, 0, {parent: wheelG, r: 0.02, cast: false}); m.rotation.z = i * Math.PI / 12; }
  const gond = []; for (let i = 0; i < 16; i++) { const g = box(1.6, 1.8, 1.6, i % 3 ? 'roofA' : 'tent', 0, 0, 0, {r: 0.2, cast: false}); scene.add(g); gond.push(g); }
  for (const sd of [-1, 1]) { const m = cyl(0.4, 0.5, 23.5, 'leg', 140 + sd * 6, 11, -70, {seg: 8}); m.rotation.z = sd * 0.26; }
  { const r = rnd(9); let n = 0; for (let i = 0; i < 3000 && n < 140; i++) { const x = lerp(-220, 330, r()), z = lerp(40, -130, r()); if (Math.abs(z) < 7 || (Math.abs(z - 9) < 3.5) || (x > 125 && x < 160 && z > -85 && z < -55) || Math.hypot(x + 12, z + 34) < 9) continue;
    if (z > 7 && z < 18 && x > -60 && x < 60) continue; if (x > STN - 12 && z > 5) continue;
    if (r() < 0.75) tree(x, S(x, z) - 0.15, z, 2.6 + r() * 2.2, 1.6 + r() * 1.2, i * 7, {leafA: 'leaf', leafB: 'leaf2'}); else add(blob(0.8 + r() * 0.8, i, 0.2, 1.4, 1.3, 0.75, 1.1), 'bush', x, S(x, z) + 0.3, z); n++; } }
  { const r = rnd(13); for (let i = 0; i < 60; i++) { const x = lerp(-120, 250, r()), z = 11.8 + r() * 2.5; if (Math.abs(x - STN) < 4) continue; add(blob(0.25, i, 0.25), r() > 0.5 ? 'flower' : 'flower2', x, 0.2, z, {cast: false}); } }
  const clouds = [cloud(sky, -60, 75, -260, 8, 51), cloud(sky, 50, 85, -280, 9, 52), cloud(sky, 160, 70, -250, 7, 53), cloud(sky, -170, 78, -270, 7, 54), cloud(sky, 260, 72, -240, 7, 55)];

  // ── лента 40 м у подъёма
  const tapeM = new THREE.Mesh((() => { const g = new THREE.PlaneGeometry(0.6, 1); g.translate(0, 0.5, 0); return g; })(), new THREE.MeshBasicMaterial({color: '#ffd23a'}));
  tapeM.position.set(-31.2, 0.05, 3.2); tapeM.renderOrder = 6; scene.add(tapeM);

  // ── вагоны
  const hlW = new THREE.MeshStandardMaterial({color: '#3a3f4a', roughness: 0.55, flatShading: true, emissive: new THREE.Color('#ffc21a'), emissiveIntensity: 0});
  const hlP = new THREE.MeshStandardMaterial({color: '#2f3238', roughness: 0.5, metalness: 0.3, flatShading: true, emissive: new THREE.Color('#ff8a1a'), emissiveIntensity: 0});
  const finMs = []; const finMk = () => { const m = new THREE.MeshStandardMaterial({color: '#c9773e', roughness: 0.35, metalness: 0.4, flatShading: true, emissive: new THREE.Color('#ff5a1a'), emissiveIntensity: 0}); finMs.push(m); return m; };
  const plateM = M('steel').clone();
  const bodyM = [M('carR'), M('carR'), M('carR'), M('carR')].map((m) => m.clone()); const bodyBase = bodyM[0].color.clone();
  const cars = []; const pawls = [];
  for (let k = 0; k < NCAR; k++) { const g = new THREE.Group(); scene.add(g); cars.push(g); const P = {parent: g};
    box(2.3, 0.14, 1.3, 'steel', 0, 0.5, 0, {...P, r: 0.03});
    add(K.rbox(2.35, 0.72, 1.45, 0.16), 'x', 0, 0.93, 0, {...P, material: bodyM[k]});
    for (const sd of [-1, 1]) box(2.37, 0.1, 0.04, 'carY', 0, 0.98, sd * 0.73, {...P, r: 0.01, cast: false});
    if (k === 0) { const m = add(new THREE.ConeGeometry(0.72, 1.0, 4), 'x', 1.55, 0.9, 0, {...P, material: bodyM[k], rot: [0, 0, -Math.PI / 2]}); m.scale.set(1, 1, 1); m.rotation.x = Math.PI / 4; }
    for (const sx of [-0.45, 0.6]) { box(0.16, 0.7, 1.15, 'seat', sx - 0.35, 1.45, 0, {...P, r: 0.06}); box(0.5, 0.12, 1.15, 'seat', sx - 0.05, 1.18, 0, {...P, r: 0.04});
      const lb = add(new THREE.TorusGeometry(0.28, 0.035, 5, 12, Math.PI), 'bar', sx + 0.08, 1.38, 0, {...P, rot: [Math.PI / 2, 0, -Math.PI / 2], cast: false}); lb.scale.set(1, 1.9, 1); }
    // колёсные узлы: на каждой стороне по два (перед/зад)
    for (const ax of [-0.8, 0.8]) for (const sd of [-1, 1]) {
      add(K.rbox(0.36, 0.86, 0.08, 0.02), 'x', ax, 0.08, sd * 0.98, {...P, material: plateM}); // боковая щека (прозрачнеет при hlW)
      box(0.3, 0.08, 0.6, 'steel', ax, -0.36, sd * 0.72, {...P, r: 0.02}); // нижняя лапа
      box(0.3, 0.1, 0.5, 'steel', ax, 0.47, sd * 0.78, {...P, r: 0.02}); // верхняя лапа
      add(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 14), 'x', ax, 0.24, sd * 0.55, {...P, material: hlW, rot: [Math.PI / 2, 0, 0]}); // сверху
      add(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 12), 'x', ax, 0.0, sd * 0.75, {...P, material: hlW}); // сбоку
      add(new THREE.CylinderGeometry(0.11, 0.11, 0.09, 12), 'x', ax, -0.2, sd * 0.58, {...P, material: hlW, rot: [Math.PI / 2, 0, 0]}); // снизу
      box(0.05, 0.05, 0.36, 'steel', ax, 0.24, sd * 0.8, {...P, r: 0.01, cast: false}); box(0.05, 0.05, 0.3, 'steel', ax, -0.2, sd * 0.8, {...P, r: 0.01, cast: false});
      cyl(0.03, 0.03, 0.2, 'steel', ax, 0.0, sd * 0.87, {...P, seg: 5, cast: false}); }
    // ребро (медное) по оси, крюк-собачка над рейкой, захват цепи
    add(K.rbox(1.15, 0.38, 0.03, 0.01), 'x', 0, 0.24, 0, {...P, material: finMk()});
    const pw = new THREE.Group(); pw.position.set(PAWL, 0.42, 0.3); g.add(pw); const arm = add(K.rbox(0.05, 0.3, 0.045, 0.01), 'x', 0, -0.15, 0, {parent: pw, material: hlP});
    add(K.rbox(0.07, 0.05, 0.05, 0.01), 'x', -0.02, -0.285, 0, {parent: pw, material: hlP}); cyl(0.04, 0.04, 0.08, 'steel', 0, 0, 0, {parent: pw, rot: [Math.PI / 2, 0, 0], seg: 6});
    pawls.push(pw);
    box(0.12, 0.3, 0.06, 'dark', 0.85, 0.3, 0, {...P, r: 0.01, cast: false}); }

  const V = new THREE.Vector3(), Qq = new THREE.Quaternion(), M4 = new THREE.Matrix4(), Sc = new THREE.Vector3(1, 1, 1), Z = new THREE.Vector3(0, 0, 1);
  const Yc = new THREE.Color('#ffd23a'), Rc = new THREE.Color('#e8302a');
  const animate = (q) => {
    const t = q.t ?? 0, s = trainS(t);
    for (let k = 0; k < NCAR; k++) { const sk = s - k * CAR; const p = carPt(sk, 0, 0, 0); cars[k].position.set(p[0], p[1], 0); cars[k].rotation.z = ta(sk);
      // крюк: на подъёме кончик лежит на пиле, иначе висит
      const sp = sk + PAWL + TIP; const onR = sp > S_LIFT0 + 2.3 && sp < S_LIFT1 - 0.4; let h = 0.27;
      if (onR) { const u = (((sp - PH) / PITCH) % 1 + 1) % 1; h = 0.165 + 0.07 * Math.max(0, (u - 0.08) / 0.92); }
      // h — высота кончика над осью рельса; рычаг 0.3 от оси на 0.42
      const dy = 0.42 - h; pawls[k].rotation.z = -Math.acos(Math.min(1, dy / 0.285)); }
    // цепь: звенья бегут вверх, пока цепь тянет
    const cpos = t < T_STOP ? VC * t : t < T_GO ? VC * T_STOP + 0.6 : VC * T_STOP + 0.6 + (liftS(Math.min(t, T_REL)) - liftS(T_GO)) + Math.max(0, t - T_REL) * VC;
    const off = ((cpos % 0.2) + 0.2) % 0.2;
    for (let i = 0; i < NL; i++) { const sl = S_LIFT0 + i * 0.2 + off; V.set(...carPt(sl, 0, -0.02, 0)); Qq.setFromAxisAngle(Z, ta(sl)); M4.compose(V, Qq, Sc); links.setMatrixAt(i, M4); }
    links.instanceMatrix.needsUpdate = true;
    const hc = q.hlC ?? 0, br = q.brk ?? 0;
    chainM.emissive.copy(Yc).lerp(Rc, sm(br)); chainM.emissiveIntensity = Math.max(sm(hc), sm(br)) * 0.9;
    rackM.emissive.copy(Yc); rackM.emissiveIntensity = sm(q.hlP ?? 0) * 0.35;
    hlP.emissiveIntensity = sm(q.hlP ?? 0) * 1.1; hlW.emissiveIntensity = sm(q.hlW ?? 0) * 0.9; { const xr = sm(q.hlW ?? 0); plateM.transparent = xr > 0.01; plateM.opacity = 1 - 0.75 * xr; plateM.depthWrite = xr < 0.5; }
    // ребро светится от тока: на тормозном участке ∝ скорости
    const v = Math.max(0, trainV(t)); finMs.forEach((m, k) => { const sk = s - k * CAR, inB = sm((sk - S_BRK0 + 0.6) / 1.2) * sm((S_BRK1 + 0.6 - sk) / 1.2); m.emissiveIntensity = Math.max(inB * Math.min(1.4, v / 12), sm(q.hlF ?? 0) * 0.5); });
    const he = sm(q.hlE ?? 0); bodyM.forEach((m, k) => { m.color.copy(bodyBase); if (k === 0 || k === NCAR - 1) m.color.lerp(Yc, 0.55 * he); });
    // колодки сжимаются
    const cl = sm((t - T_CLAMP + 0.25) / 0.35); pads.forEach(({m, sd}) => { m.position.z = sd * lerp(0.3, 0.05, cl); });
    const tp = sm(q.tape ?? 0); tapeM.scale.y = Math.max(0.001, 42.6 * tp); tapeM.visible = tp > 0.005;
    sky.position.x = tx(s) - 40; // купол неба (R=400) едет за поездом — дальние камеры не вылезают за него
    wheelG.rotation.z = t * 0.05; gond.forEach((g, i) => { const a = t * 0.05 + i / 16 * Math.PI * 2; g.position.set(140 + 19 * Math.cos(a), 22 + 19 * Math.sin(a) - 1.2, -70); });
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.4 + 0.1 * i) - sky.position.x; });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
