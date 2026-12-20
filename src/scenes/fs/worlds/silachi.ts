// @ts-nocheck
// Мир «Топ-5 машин-силачей» (21.12, «ШТА?!»): морской порт (1 ед. = 10 м), берег справа (x > QX), море слева.
// №5 автокран (берег, ближний), №4 Big Carl на кольце (берег), №3 Sleipnir (море), №2 Taisun над доком между пирсом и берегом,
// №1 Pioneering Spirit (катамаран со щелью) снимает верх платформы на ногах.
// q: t, tele (0..1 стрела автокрана), ltmUp (0..1 груз), carl (0..1 поворот), carlUp (0..1 купол вверх), sl (0..1 Sleipnir поднимает),
//    ts (0..1 Taisun поднимает), tsBarge (0..1 баржа уходит), ps (0..1 подход), bal (0..1 садится ниже), lift (0..1 подъём верха)
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise} from '../kit';

export const NEAR = 1;
const BED = -6, QX = 12, QY = 0.8;
const LTM = [22, 14], CARL = [34, -22], SL = [-30, -62], TS = [6.5, -52];
const PS = {x: -60, L: 38.2, B: 12.4, D: 1.5, F: 2.2};
const ZS = -40, PZ = ZS + PS.L - 6.5; // корма у платформы; центр ног платформы
const TOP0 = 2.45;
const LX = LTM[1] - 0.5 - 0.42 * 0 - 9.75 * Math.cos(1.18) - 0.1; // z груза автокрана под концом стрелы
export const T = {
  ps: [PS.x + 4, 4.5, ZS + 12], top: [PS.x, 4.6, PZ], beams: [PS.x + 4.4, 2.6, PZ + 2], slot: [PS.x, 1.2, ZS + PS.L - 1], legs: [PS.x + 1.8, 0.8, PZ + 2.6],
  ltm: [LTM[0], 1.4, LTM[1]], boom: [LTM[0] + 0.8, 6.5, LTM[1] - 2], ltmLoad: [LTM[0] + 3.2, 3.2, LTM[1] - 2],
  carl: [CARL[0], 3, CARL[1]], ring: [CARL[0] - 3.2, 1.0, CARL[1] + 2.4], dome: [CARL[0] - 12.9, 7.5, CARL[1]],
  sl: [SL[0], 3.5, SL[1] - 4], slCranes: [SL[0] - 3.5, 9, SL[1] + 9], slLoad: [SL[0], 7, SL[1] + 20],
  ts: [TS[0], 13.5, TS[1]], tsLoad: [TS[0], 6, TS[1] + 3.2], tsBarge: [TS[0] + 3, 0.6, TS[1] + 4],
  eiffel: [PS.x, 6, PZ],
};
export const ORBITS = {
  hook: {c: [PS.x, 3, PZ - 6], r: [56, 46], h: [16, 12], a: [-62, 36], fov: 42},
  mid: {c: [SL[0], 6, SL[1] + 12], r: [44, 38], h: [15, 11], a: [70, -10], fov: 42},
  fin: {c: [PS.x, 3, PZ - 6], r: [46, 56], h: [12, 16], a: [36, -62], fov: 42},
};
const oEnd = (o) => { const a = o.a[1] * Math.PI / 180; return {pos: [o.c[0] + o.r[1] * Math.sin(a), o.c[1] + o.h[1], o.c[2] + o.r[1] * Math.cos(a)], look: [...o.c], fov: o.fov}; };
const oStart = (o) => { const a = o.a[0] * Math.PI / 180; return {pos: [o.c[0] + o.r[0] * Math.sin(a), o.c[1] + o.h[0], o.c[2] + o.r[0] * Math.cos(a)], look: [...o.c], fov: o.fov}; };
export const CAMS = {
  hookEnd: oEnd(ORBITS.hook), midStart: oStart(ORBITS.mid), midEnd: oEnd(ORBITS.mid), finStart: oStart(ORBITS.fin),
  wide: {pos: [-14, 30, 20], look: [-14, 4, -52], fov: 42},
  wideB: {pos: [-4, 28, 24], look: [-6, 4, -46], fov: 42},
  r5a: {pos: [LTM[0] + 11, 4.5, LTM[1] + 11], look: [LTM[0] + 0.5, 2.6, LTM[1] - 1], fov: 42},
  r5b: {pos: [LTM[0] + 15, 7, LTM[1] + 13], look: [LTM[0] + 0.5, 4.8, LTM[1] - 1.5], fov: 42},
  r4a: {pos: [CARL[0] + 20, 9, CARL[1] + 24], look: [CARL[0] - 2, 6, CARL[1]], fov: 42},
  r4b: {pos: [CARL[0] + 14, 13, CARL[1] + 30], look: [CARL[0] - 3, 8, CARL[1] - 1], fov: 42},
  r2a: {pos: [TS[0] + 18, 9, TS[1] + 30], look: [TS[0], 6.5, TS[1]], fov: 42},
  r2b: {pos: [TS[0] + 12, 8, TS[1] + 26], look: [TS[0] - 0.5, 7, TS[1]], fov: 42},
  r1a: {pos: [PS.x + 28, 15, ZS + 32], look: [PS.x, 1.5, ZS - 12], fov: 42},
  r1b: {pos: [PS.x + 28, 12, PZ + 30], look: [PS.x, 2.0, PZ - 4], fov: 42},
  r1c: {pos: [PS.x + 21, 8.5, PZ + 23], look: [PS.x, 2.6, PZ - 1], fov: 42},
  r1d: {pos: [PS.x + 28, 13, PZ + 31], look: [PS.x, 3.2, PZ - 3], fov: 42},
  qa: {pos: [-85, 22, 30], look: [-38, 3, -42], fov: 42},
  cover: {pos: [PS.x + 30, 12, PZ + 30], look: [PS.x, 3, PZ - 6], fov: 42},
};

export function build(scene, sky) {
  const K = makeKit(scene, {seabed: '#6f8f96', quayC: '#c2b8a6', quayD: '#8f897e', psHull: '#34507a', psDeck: '#8d949c', bottom: '#b8473c', yellowL: '#f2c23a',
    orange: '#e0773c', slHull: '#c9d2da', slDeck: '#7d8790', tsBlue: '#3f6fb4', module: '#d9dcd6', hall: '#b6a38c', hallRoof: '#7f8f9c', dome: '#cfd3d6', bargeC: '#5a5f6c'});
  const {add, box, cyl, cloud, M} = K;

  // ── море, дно, холмы-кольцо
  { const g = new THREE.PlaneGeometry(700, 700, 70, 70); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, BED + 0.6 * vnoise(p.getX(i) * 0.05, 1, p.getZ(i) * 0.05)); g.computeVertexNormals(); add(g, 'seabed', 0, 0, 0, {cast: false}); }
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), M('water', {water: 1, opacity: 0.88, smooth: true})); m.geometry.rotateX(-Math.PI / 2); m.renderOrder = 5; scene.add(m); }
  { const P = [], I = [], NA = 96, NR = 8;
    for (let j = 0; j <= NR; j++) for (let i = 0; i <= NA; i++) { const a = (i / NA) * Math.PI * 2, r = lerp(230, 300, j / NR), x = Math.cos(a) * r, z = Math.sin(a) * r;
      P.push(x, -0.5 + (6 + 10 * (0.5 + 0.5 * Math.sin(a * 5 + 1.3))) * Math.sin((j / NR) * Math.PI * 0.9) + 2 * vnoise(x * 0.05, 2, z * 0.05), z); }
    for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + 1, c = a + NA + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const ng = g.toNonIndexed(); ng.computeVertexNormals();
    const m = add(ng, 'hillFar', 0, 0, 0, {cast: false, recv: false}); m.material = m.material.clone(); m.material.side = THREE.DoubleSide; }

  // ── берег (x > QX) и пирс дока Taisun (x от -3 до 1)
  box(90, QY - BED, 240, 'quayC', QX + 45, (QY + BED) / 2, -20, {r: 0.05, cast: false});
  box(0.5, 0.5, 240, 'quayD', QX + 0.3, QY + 0.25 + 0.03, -20, {cast: false});
  box(4, QY - BED, 44, 'quayC', -1, (QY + BED) / 2, TS[1], {r: 0.05, cast: false});
  // склады, деревья, фонари на берегу
  { const r = rnd(17); [[48, -60], [56, -40], [50, 0], [58, 22], [46, 40], [62, -78], [40, 56]].forEach(([x, z], i) => {
    const w = 6 + r() * 4, d = 8 + r() * 6, h = 2.2 + r() * 1.6; box(w, h, d, 'hall', x, QY + h / 2 + 0.03, z, {r: 0.05});
    box(w + 0.4, 0.35, d + 0.4, 'hallRoof', x, QY + h + 0.2, z, {r: 0.05, cast: false});
    for (let k = -1; k <= 1; k++) box(0.15, 1.1, 1.6, 'dark', x - w / 2 - 0.08, QY + 0.6, z + k * d / 3.5, {cast: false}); }); }
  for (let z = -100; z < 70; z += 6.5) { if (Math.abs(z - LTM[1]) < 7 || Math.abs(z - CARL[1]) < 12 || Math.abs(z - TS[1]) < 9) continue; K.tree(QX + 2.0, QY + 0.02, z, 0.9, 0.55, 900 + z); }
  for (let z = -96; z < 70; z += 14) { cyl(0.05, 0.06, 1.4, 'dark', QX + 1.0, QY + 0.7, z, {seg: 5}); add(new THREE.SphereGeometry(0.14, 8, 6), 'lamp', QX + 1.0, QY + 1.45, z, {mat: {emissive: 1, ei: 1.2}, cast: false}); }
  // контейнеры штабелем на берегу (фон)
  { const r = rnd(5), cols = ['orange', 'tsBlue', 'red', 'yellowL', 'leafDark'];
    for (let i = 0; i < 14; i++) for (let k = 0; k < 2; k++) { const x = 24 + (i % 7) * 1.3, z = 34 + Math.floor(i / 7) * 3.2; if (r() < 0.25 && k) continue;
      box(1.2, 0.26, 2.6, cols[Math.floor(r() * 5)], x, QY + 0.16 + k * 0.29, z, {r: 0.02}); } }

  // тросы: тонкий цилиндр между двумя точками
  const ropes = [];
  const rope = (r = 0.045) => { const m = cyl(r, r, 1, 'dark', 0, 0, 0, {seg: 5, cast: false}); ropes.push(m); return m; };
  const setRope = (m, a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B); m.position.copy(A).add(B).multiplyScalar(0.5); m.scale.set(1, Math.max(0.001, len), 1);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); };

  // ── №5 автокран: шасси 9 осей, телескоп
  const ltm = {};
  { const [x, z] = LTM, g = new THREE.Group(); g.position.set(x, QY, z); scene.add(g);
    box(0.36, 0.22, 2.1, 'yellowL', 0, 0.3, 0, {parent: g, r: 0.03}); box(0.36, 0.26, 0.34, 'yellowL', 0, 0.43, 1.02, {parent: g, r: 0.04});
    box(0.3, 0.12, 0.2, 'glassDark', 0, 0.5, 1.12, {parent: g, cast: false});
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) cyl(0.09, 0.09, 0.08, 'tyre', s * 0.2, 0.1, -0.95 + i * 0.2 + (i > 1 ? 0.06 : 0), {parent: g, seg: 10, rot: [0, 0, Math.PI / 2], cast: false});
    for (const s of [-1, 1]) for (const zz of [-0.9, 0.75]) { box(0.7, 0.05, 0.06, 'dark', s * 0.45, 0.22, zz, {parent: g, cast: false}); box(0.14, 0.03, 0.14, 'quayD', s * 0.78, 0.02, zz, {parent: g, cast: false}); }
    const tt = new THREE.Group(); tt.position.set(0, 0.42, -0.5); g.add(tt);
    cyl(0.2, 0.2, 0.06, 'dark', 0, 0, 0, {parent: tt, seg: 12}); box(0.34, 0.24, 0.55, 'yellowL', 0, 0.15, 0.0, {parent: tt, r: 0.03});
    box(0.34, 0.3, 0.3, 'dark', 0, 0.2, -0.45, {parent: tt, r: 0.02});
    const boom = new THREE.Group(); boom.position.set(0, 0.3, 0.1); tt.add(boom); boom.rotation.x = 1.18; // наклон стрелы к -z
    const secs = [];
    for (let i = 0; i < 6; i++) { const w = 0.22 - i * 0.025; const s = new THREE.Group(); boom.add(s); box(w, w, 1.75, i % 2 ? 'yellowL' : 'orange', 0, 0, -0.85 - i * 0.04, {parent: s, r: 0.02}); secs.push(s); }
    ltm.g = g; ltm.tt = tt; ltm.boom = boom; ltm.secs = secs;
    ltm.load = new THREE.Group(); scene.add(ltm.load);
    box(1.0, 0.75, 0.9, 'tsBlue', 0, 0.375, 0, {parent: ltm.load, r: 0.04}); for (let k = -1; k <= 1; k++) box(1.02, 0.6, 0.06, 'dark', 0, 0.38, k * 0.28, {parent: ltm.load, cast: false});
    ltm.hook = rope(0.03); }

  // ── №4 Big Carl: кольцевой рельс, поворотная платформа, стрела, противовес
  const carl = {};
  { const [x, z] = CARL; const R = 3.2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.22, 6, 48), M('quayD')); ring.rotation.x = Math.PI / 2; ring.position.set(x, QY + 0.2, z); scene.add(ring);
    box(2 * R + 0.6, 0.06, 2 * R + 0.6, 'concrete', x, QY + 0.03, z, {cast: false});
    const g = new THREE.Group(); g.position.set(x, QY + 0.42, z); scene.add(g);
    box(2 * R, 0.3, 1.0, 'dark', 0, 0, 0, {parent: g, r: 0.03}); box(1.0, 0.3, 2 * R, 'dark', 0, 0, 0, {parent: g, r: 0.03});
    for (const s of [-1, 1]) for (const a of [0, 1]) box(0.5, 0.4, 0.5, 'orange', a ? s * R : 0, 0.2, a ? 0 : s * R, {parent: g, cast: false});
    box(2.4, 2.2, 2.4, 'module', R * 0.95, 1.25, 0, {parent: g, r: 0.05}); // противовес
    box(1.2, 0.9, 1.2, 'orange', -0.6, 0.6, 0, {parent: g, r: 0.04});
    const boom = new THREE.Group(); boom.position.set(-R * 0.6, 0.4, 0); g.add(boom); boom.rotation.z = -1.05; // от -x вверх
    for (const s of [-0.5, 0.5]) box(22, 0.32, 0.32, 'orange', -11, 0, s, {parent: boom, r: 0.03});
    for (let i = 1; i < 11; i++) box(0.16, 0.16, 1.0, 'orange', -i * 2, 0, 0, {parent: boom, cast: false});
    const mast = new THREE.Group(); mast.position.set(R * 0.3, 0.4, 0); g.add(mast); box(10, 0.3, 0.3, 'dark', 5 * -1, 0, 0, {parent: mast, r: 0.03}); mast.rotation.z = -1.95;
    carl.g = g; carl.boom = boom; carl.mast = mast; carl.R = R;
    carl.stay1 = rope(0.04); carl.stay2 = rope(0.04); carl.hook = rope(0.05);
    // купол-груз
    carl.dome = new THREE.Group(); scene.add(carl.dome);
    add(new THREE.SphereGeometry(2.0, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 'dome', 0, 0, 0, {parent: carl.dome});
    cyl(2.02, 2.02, 0.3, 'quayD', 0, 0.12, 0, {parent: carl.dome, seg: 16});
    // стены будущего реактора (на них опускают)
    cyl(2.2, 2.2, 1.6, 'concrete', x - 12.9, QY + 0.8, z, {seg: 16});
  }

  // ── №3 Sleipnir: полупогружное судно, два крана на корме (+z), баржа с модулем
  const sl = {};
  { const [x, z] = SL, g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    for (const s of [-1, 1]) { box(3.2, 1.8, 22, 'slHull', s * 3.6, -1.6, 0, {parent: g, r: 0.3}); for (const zz of [-8, -2.7, 2.7, 8]) cyl(1.1, 1.1, 2.4, 'slHull', s * 3.6, 0.6, zz, {parent: g, seg: 12}); }
    box(10.4, 1.3, 21, 'slDeck', 0, 2.4, 0, {parent: g, r: 0.08}); box(10.6, 0.25, 21.2, 'red', 0, 1.75, 0, {parent: g, r: 0.03, cast: false});
    box(8, 3.2, 3.2, 'white', 0, 4.65, -8.6, {parent: g, r: 0.06}); for (let y = 3.6; y < 6.1; y += 0.7) box(8.3, 0.22, 3.5, 'glassDark', 0, y, -8.6, {parent: g, cast: false, r: 0.02});
    box(4, 0.2, 4, 'yellowL', 0, 6.4, -8.6, {parent: g, cast: false});
    sl.booms = [];
    for (const s of [-1, 1]) { cyl(1.5, 1.7, 1.6, 'white', s * 3.4, 3.9, 8.2, {parent: g, seg: 14}); box(2.6, 2.0, 3.2, 'white', s * 3.4, 5.6, 7.6, {parent: g, r: 0.06});
      const b = new THREE.Group(); b.position.set(s * 3.4, 5.6, 9.0); g.add(b); b.rotation.x = -0.95;
      for (const k of [-0.45, 0.45]) box(0.36, 0.36, 15, 'white', k, 0, 7.5, {parent: b, r: 0.03});
      for (let i = 1; i < 7; i++) box(1.0, 0.16, 0.16, 'white', 0, 0, i * 2.1, {parent: b, cast: false});
      sl.booms.push({b, s, r1: rope(0.06), r2: rope(0.06)}); }
    // баржа и модуль
    box(9, 1.2, 8, 'bargeC', x, 0.2, z + 20, {r: 0.1});
    sl.load = new THREE.Group(); scene.add(sl.load);
    box(7, 2.4, 6.4, 'module', 0, 1.2, 0, {parent: sl.load, r: 0.06}); box(3, 1.4, 2.4, 'orange', -1.5, 3.1, -1, {parent: sl.load, r: 0.04});
    for (let y = 0.5; y < 2.3; y += 0.6) box(7.2, 0.14, 6.6, 'quayD', 0, y, 0, {parent: sl.load, cast: false, r: 0.02});
    cyl(0.3, 0.45, 3.6, 'red', 2.3, 4.2, 1.8, {parent: sl.load, seg: 6}); box(2.4, 0.12, 2.4, 'yellowL', 1.6, 2.46, -1.6, {parent: sl.load, cast: false});
    sl.g = g; }

  // ── №2 Taisun: козловой кран над доком (ноги на пирсе x≈-1 и на берегу x≈14), баржа с модулем
  const ts = {};
  { const [x, z] = TS, H = 13.3, xs = [-1, 14];
    for (const lx of xs) for (const dz of [-4, 4]) { box(1.0, H, 1.0, 'tsBlue', lx, QY + H / 2 + 0.03, z + dz, {r: 0.05});
      box(1.4, 0.5, 1.4, 'dark', lx, QY + 0.28, z + dz, {cast: false}); }
    for (const lx of xs) box(1.1, 1.0, 9.2, 'tsBlue', lx, QY + H - 0.5, z, {r: 0.05});
    for (const dz of [-3.2, 3.2]) box(16.4, 1.6, 1.3, 'tsBlue', x, QY + H + 0.8, z + dz, {r: 0.05});
    box(5, 1.2, 4, 'white', xs[1] - 1, QY + H + 2.2, z, {r: 0.05}); box(1.6, 1.0, 1.6, 'white', xs[1], QY + H - 2.0, z + 5.0, {r: 0.04});
    ts.trolleys = []; for (const dx of [-3.5, 3.5]) for (const dz of [-3.2, 3.2]) { box(1.6, 0.6, 1.6, 'yellowL', x + dx, QY + H + 1.9, z + dz, {r: 0.04}); ts.trolleys.push([x + dx, QY + H + 1.6, z + dz, rope(0.07)]); }
    ts.barge = new THREE.Group(); scene.add(ts.barge); box(9.6, 1.4, 12, 'bargeC', 0, 0.1, 0, {parent: ts.barge, r: 0.1}); box(9.8, 0.2, 12.2, 'red', 0, -0.4, 0, {parent: ts.barge, cast: false});
    ts.load = new THREE.Group(); scene.add(ts.load);
    box(9, 2.8, 8, 'module', 0, 1.4, 0, {parent: ts.load, r: 0.06}); box(4, 1.6, 3, 'orange', 2, 3.6, 1.6, {parent: ts.load, r: 0.04}); box(2.6, 1.2, 2.6, 'white', -2.4, 3.4, -1.8, {parent: ts.load, r: 0.04});
    for (let y = 0.6; y < 2.7; y += 0.7) box(9.2, 0.14, 8.2, 'quayD', 0, y, 0, {parent: ts.load, cast: false, r: 0.02});
    ts.x = x; ts.z = z; ts.H = H; }

  // ── №1 Pioneering Spirit: катамаран со щелью от носа (+z), балки-подъёмники по краям щели
  const planShape = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z))); s.closePath(); return s; };
  const plan = (L, B, n, nl) => { const h = B / 2; return planShape([[-h + 0.3, 0], [h - 0.3, 0], [h, 0.4], [h, L - 1.2], [h - 0.6, L], [n + 0.3, L], [n, L - 0.4], [n, L - nl], [-n, L - nl], [-n, L - 0.4], [-n - 0.3, L], [-h + 0.6, L], [-h, L - 1.2], [-h, 0.4]]); };
  const ps = {};
  { const g = new THREE.Group(); scene.add(g); const inner = new THREE.Group(); g.add(inner); const s = PS;
    const sh = plan(s.L, s.B, 2.95, 12.2);
    const lo = new THREE.ExtrudeGeometry(sh, {depth: s.D - 0.3, bevelEnabled: false}); lo.rotateX(-Math.PI / 2); lo.translate(0, -s.D, 0); add(lo, 'bottom', 0, 0, 0, {parent: inner});
    const up = new THREE.ExtrudeGeometry(sh, {depth: s.F + 0.3, bevelEnabled: false}); up.rotateX(-Math.PI / 2); up.translate(0, -0.3, 0);
    add(up, 'psHull', 0, 0, 0, {parent: inner, material: [M('psDeck'), M('psHull')]});
    const house = (x, y, z, w, h, d) => { box(w, h, d, 'white', x, y + h / 2 + 0.03, z, {parent: inner, r: 0.05}); for (let yy = y + 0.6; yy < y + h - 0.3; yy += 0.8) box(w + 0.3, 0.22, d + 0.3, 'glassDark', x, yy, z, {parent: inner, cast: false, r: 0.02}); };
    house(0, s.F, 4.0, 10.5, 3.2, 5.0); house(0, s.F + 3.2, 3.2, 6, 1.6, 2.6);
    cyl(0.5, 0.5, 2.2, 'dark', -3.8, s.F + 4.3, 2.2, {parent: inner, seg: 8}); cyl(0.5, 0.5, 2.2, 'dark', 3.8, s.F + 4.3, 2.2, {parent: inner, seg: 8});
    box(4, 1.6, 2, 'white', -3.6, s.F + 0.83, 12, {parent: inner}); box(3, 0.12, 3, 'yellowL', 3.4, s.F + 0.09, 14, {parent: inner, cast: false});
    const beams = new THREE.Group(); inner.add(beams);
    for (const side of [-1, 1]) for (let k = 0; k < 6; k++) { box(1.8, 0.5, 0.9, 'yellowL', side * 3.55, s.F - 0.03, s.L - 10.8 + k * 1.85, {parent: beams, r: 0.03});
      box(0.5, 0.9, 0.5, 'dark', side * 4.0, s.F - 0.5, s.L - 10.8 + k * 1.85, {parent: inner, cast: false}); }
    ps.g = g; ps.inner = inner; ps.beams = beams;
    ps.wake = add(new THREE.PlaneGeometry(PS.B * 0.9, 12).rotateX(-Math.PI / 2), 'white', 0, 0.12, -6, {parent: g, mat: {water: 1, opacity: 0.45}, cast: false, ro: 6}); }
  // платформа: 4 ноги-фермы со дна, связи, верхнее строение
  for (const dx of [-1.8, 1.8]) for (const dz of [-2.6, 2.6]) cyl(0.28, 0.42, TOP0 - 0.05 - BED, 'yellowL', PS.x + dx, (TOP0 - 0.05 + BED) / 2, PZ + dz, {seg: 8});
  for (const dz of [-2.6, 2.6]) box(4.0, 0.28, 0.28, 'yellowL', PS.x, 0.9, PZ + dz, {cast: false});
  const top = new THREE.Group(); top.position.set(PS.x, TOP0, PZ); scene.add(top);
  box(8.0, 0.5, 7.6, 'quayD', 0, 0.25, 0, {parent: top}); box(5.2, 1.8, 3.2, 'module', -0.6, 1.43, -1.9, {parent: top, r: 0.05});
  for (let y = 0.95; y < 2.3; y += 0.6) box(5.4, 0.14, 3.4, 'glassDark', -0.6, y, -1.9, {parent: top, cast: false, r: 0.02});
  box(2.2, 1.3, 2.6, 'orange', -1.6, 1.18, 2.0, {parent: top, r: 0.04}); cyl(0.35, 0.6, 3.8, 'red', 2.2, 2.43, 2.4, {parent: top, seg: 6});
  box(3.2, 0.12, 3.2, 'yellowL', 1.3, 3.0 + 0.03, -1.9, {parent: top, cast: false});
  { const b = new THREE.Group(); b.position.set(2.5, 0.5, 0.8); top.add(b); box(0.5, 0.5, 4.5, 'orange', 0, 0, 2.2, {parent: b, r: 0.03}); b.rotation.x = 0.6; }

  const clouds = [cloud(sky, -40, 30, -140, 4.0, 51), cloud(sky, 10, 34, -160, 4.5, 52), cloud(sky, 60, 28, -120, 3.2, 53), cloud(sky, -90, 32, -60, 4.0, 54), cloud(sky, 40, 36, 150, 4.2, 55), cloud(sky, -120, 30, 40, 3.6, 56)];

  const V = new THREE.Vector3();
  const wp = (obj, x, y, z) => { V.set(x, y, z); obj.localToWorld(V); return [V.x, V.y, V.z]; };
  const animate = (q) => {
    const t = q.t;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.25 + 0.06 * i); });
    // №5: телескоп выдвигается (6 секций по 1.6), груз поднимается
    { const e = sm(q.tele ?? 0); ltm.secs.forEach((s, i) => { s.position.z = -i * 1.6 * e; }); ltm.tt.rotation.y = 0;
      ltm.g.updateMatrixWorld(true); const tip = wp(ltm.secs[5], 0, -0.1, -1.7);
      const up = sm(q.ltmUp ?? 0), ly = QY + 0.03 + 2.2 * up; ltm.load.position.set(LTM[0], ly, LX); ltm.hook.visible = e > 0.97;
      if (ltm.hook.visible) setRope(ltm.hook, tip, [LTM[0], ly + 0.75, LX]); }
    // №4: Big Carl поворачивается с куполом
    { const a = -1.0 + (q.carl ?? 0) * 1.0; carl.g.rotation.y = a; carl.g.updateMatrixWorld(true);
      const tip = wp(carl.boom, -22, 0, 0), mt = wp(carl.mast, -10, 0, 0), base = wp(carl.g, carl.R * 0.95, 2.3, 0);
      setRope(carl.stay1, mt, tip); setRope(carl.stay2, mt, base);
      const up = sm(q.carlUp ?? 0), dy = QY + 0.03 + 6.5 * up;
      carl.dome.position.set(tip[0], dy, tip[2]); setRope(carl.hook, tip, [tip[0], dy + 2.0, tip[2]]); }
    // №3: Sleipnir поднимает модуль с баржи
    { const u = sm(q.sl ?? 0), [x, z] = SL; sl.load.position.set(x, 0.8 + 0.03 + 5.5 * u, z + 20); sl.g.updateMatrixWorld(true);
      sl.booms.forEach(({b, s, r1, r2}) => { const tip = wp(b, 0, 0, 15); const tx = x + s * 1.6, ty = sl.load.position.y + 4.0;
        setRope(r1, tip, [tx, ty, z + 18.5]); setRope(r2, tip, [tx, ty, z + 21.5]); }); }
    // №2: Taisun поднимает модуль, баржа уходит
    { const u = sm(q.ts ?? 0), bz = sm(q.tsBarge ?? 0); ts.barge.position.set(ts.x, 0, ts.z + 2 + 24 * bz);
      ts.load.position.set(ts.x, 0.83 + 6.0 * u, ts.z + 2);
      ts.trolleys.forEach(([x, y, z, r]) => setRope(r, [x, y, z], [x * 0.6 + ts.x * 0.4, ts.load.position.y + 2.8, z * 0.6 + (ts.z + 2) * 0.4])); }
    // №1: катамаран подходит (уже осев), подводит балки, всплывает и поднимает верх
    { const v = q.ps ?? 0, a = sm(v), b = sm(q.bal ?? 0), l = sm(q.lift ?? 0);
      ps.g.position.set(PS.x, 0, ZS - 34 * (1 - a)); ps.wake.visible = v > 0.002 && v < 0.998;
      ps.inner.position.y = -0.6 * b + 0.6 * l; ps.beams.position.y = 0.9 * l;
      top.position.y = TOP0 + Math.max(0, 1.5 * l - 0.6 * b - 0.03 * 0); }
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
