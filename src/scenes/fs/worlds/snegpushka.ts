// @ts-nocheck
// Мир «Как устроена снежная пушка» (05.12, «Разберём!»): горнолыжный склон в сумерках (1 ед. = 1 м), склон падает по +x.
// Пушка-вентилятор на мачте: бочка (передняя половина lid уезжает), винт, мотор, кольцо форсунок, в центре — красные сопла-зародыши.
// Срез z=0: под трассой труба от пруда на горе (насосная), стояк к гидранту у пушки, вода бежит точками.
// Струя: капли (голубые) → льдинки (белые) по дуге на ~28 м, сугроб растёт. Лупа: капля + кристаллик → ледяной шарик; снежинка рядом.
// Структура как vetryak.ts / gradirnya.ts.
// q: t, cut (0 целая → 1 разрез), fan (обороты 0..1), spray, frz (замерзание в полёте), ring, nuc, flow, lens, mac, cmp, pile, drain, fall, glow.
import * as THREE from 'three';
import {makeKit, cutFace, hills, ground, rnd, sm, lerp, vnoise, house} from '../kit';

export const NEAR = 0.4;
const PX = -22, PZ = -13; // пруд
function S0(x, z) { return -0.3 * x + 0.25 * vnoise(x * 0.15, 1, z * 0.15) + 7 * sm((-z - 30) / 22) * (0.6 + 0.4 * Math.sin(x * 0.07)); }
const PL = S0(PX, PZ);
export function S(x, z) {
  const d = Math.hypot(x - PX, z - PZ), w = 1 - sm((d - 9) / 6);
  return lerp(S0(x, z), PL, w) - 2.6 * (1 - sm((d - 5) / 2.5));
}
const GX = 0, GZ = -3, GY = S(GX, GZ), BH = 3.3, YAW = 0.6, BR = 0.7, BL = 0.8; // пушка: центр бочки на высоте BH, полудлина BL
const DIR = [Math.cos(YAW), 0, -Math.sin(YAW)], SIDE = [Math.sin(YAW), 0, Math.cos(YAW)], TILT = 0.3;
const BC = [GX, GY + BH, GZ];
const at = (f, s = 0, u = 0) => [BC[0] + DIR[0] * f * Math.cos(TILT) + SIDE[0] * s, BC[1] + f * Math.sin(TILT) + u, BC[2] + DIR[2] * f * Math.cos(TILT) + SIDE[2] * s];
const MZ = at(BL + 0.1); // срез ствола
const HX = GX - 1.6; // стояк к гидранту
const PD = 1.8, PR = 0.3; // глубина трубы, радиус
const P0 = -14; // начало трубы у насосной
const yP = (x) => S0(x, 0) - PD;
const LZ = [-0.6, 0.55]; // лупа
const LC = [2.3, GY + 5.6, -0.4];
const COL = {snowCut: '#e8eef6', soil: '#6e5446', clay: '#b98462', rock: '#7d8297', pipeC: '#7b828e', pipeIn: '#3f86c8', hydr: '#d84a3a',
  gunB: '#e9e4da', gunIn: '#9aa1ad', fanC: '#3d4452', motor: '#5c6472', ringC: '#c9ced6', nucC: '#e0533a', pole: '#5b616c', lampH: '#ffe7a8',
  chair: '#c8483a', cable: '#2f323a', pump: '#c9b79a', lensF: '#8a5a32', lensBg: '#e3edf6', drop: '#4f9fe6', crys: '#ffffff', hut: '#b8744a'};
const LB = [0, 0.6, 1.4, 3.6, 30];
const LAYERS = ['snowCut', 'soil', 'clay', 'rock'];
export const T = {
  gun: at(0, 0, BR + 0.05), fan: at(-0.3, 0.2, 0.1), motor: at(-0.75, 0.1, -0.1), ring: at(BL + 0.05, 0.3, BR - 0.05), nuc: at(BL + 0.12, 0.12, 0.05),
  pipe: [-14, yP(-14) + 0.25, 0.1], riser: [HX, S0(HX, 0) - 0.8, 0.1], hyd: [HX, S(HX, -0.6) + 0.9, -0.6], pond: [PX + 2, PL - 0.55, PZ + 3],
  pump: [P0, S(P0, -2.6) + 2.6, -2.6], pile: [GX + 21, S(GX + 21, -17) + 1.2, -17], spray: at(9, 0, 2.2), lift: [-10, S0(-10, -24) + 8.5, -24],
  drop: [LC[0] - 0.55, LC[1] + 0.05, LC[2] + 0.3], crys: [LC[0], LC[1], LC[2] + 0.3], ball: [LC[0] + 0.5, LC[1], LC[2] + 0.3], flake: [LC[0] - 0.5, LC[1], LC[2] + 0.3],
  trail: [GX + 12, S0(GX + 12, -12) + 0.3, -12], pipeA: [-9, yP(-9) + 0.25, 0.1], ice: at(BL + 1.3, 0.1, 0.25),
};

export const CAMS = {
  hook: {pos: [-3.2, 2.52, 7], look: [1.4, 4.12, -4.5], fov: 40},
  side: {pos: [3.57, 4.12, 3.28], look: [0, 3.12, -3], fov: 40},
  cutc: {pos: [2.27, 4.42, 1.02], look: [0, 3.42, -3], fov: 40},
  pond: {pos: [-8, 21, 46], look: [-9.5, 5, -8], fov: 40},
  sect: {pos: [-8, 6, 20], look: [-8, 3.5, -1], fov: 40},
  ring: {pos: [4.59, 4.68, -3.48], look: [0.71, 3.78, -3.49], fov: 40},
  nuc: {pos: [3.09, 4.13, -3.54], look: [0.71, 3.78, -3.49], fov: 40},
  nuc2: {pos: [3.0, 4.6, 0.6], look: [0.9, 3.9, -3.6], fov: 40},
  arc: {pos: [-3.26, 5.72, 2.04], look: [7.32, 3.97, -9.22], fov: 40},
  lens: {pos: [2.3, 5.95, 5.0], look: [2.3, 5.8, -0.4], fov: 40},
  lens2: {pos: [2.3, 5.88, 4.3], look: [2.3, 5.8, -0.4], fov: 40},
  trail: {pos: [32.72, -6.17, -16.91], look: [7.1, 5.18, -7.85], fov: 40},
  pond2: {pos: [-14, 14, 10], look: [-21, 6, -13], fov: 40},
  wide: {pos: [6, 10, 32], look: [-4, 3, -12], fov: 40},
  end: {pos: [-1, 2.82, 11], look: [2.5, 4.72, -6], fov: 40},
  cover: {pos: [-5, 2.82, 9.5], look: [3, 4.42, -5], fov: 40},
};

function halfCyl(r, L, n = 14, back = true) { return new THREE.CylinderGeometry(r, r, L, n, 1, true, back ? Math.PI / 2 : -Math.PI / 2, Math.PI); }

export function build(scene, sky) {
  const K = makeKit(scene, COL);
  const {add, box, cyl, blob, cloud, fir, pipe} = K;
  // ── разрез: дыры под трубу (по колонкам) и стояк
  const holes = [];
  for (let x = P0 - 0.3; x < HX + 0.3; x += 0.25) { const yc = yP(x + 0.125); holes.push({x0: x, x1: x + 0.25, y0: yc - PR + 0.02, y1: yc + PR - 0.02}); }
  holes.push({x0: HX - PR + 0.02, x1: HX + PR - 0.02, y0: yP(HX), y1: S0(HX, 0) + 2});
  holes.push({x0: P0 - PR + 0.02, x1: P0 + PR - 0.02, y0: yP(P0), y1: S0(P0, 0) + 2});
  cutFace(K, LAYERS, (k, x) => S(x, 0) - LB[k] + (k ? 0.12 * Math.sin(x * 0.5 + k * 1.7) : 0), -80, 70, holes, 0, 0.25);
  ground(K, S, 'snow', -80, 70, -70, 0.9);
  hills(K, 'snowShade', -69.5, -110, (x, z) => S0(x, -70) + 14 * sm((-z - 70) / 30) * (0.55 + 0.45 * Math.sin(x * 0.06 + 0.8)) + 2 * vnoise(x * 0.1, 0, z * 0.1), 3);
  hills(K, 'hillFar', -108, -200, (x, z) => S0(x, -70) + 14 + 30 * sm((-z - 108) / 60) * (0.5 + 0.5 * Math.sin(x * 0.035 + 2.5)) + 4 * vnoise(x * 0.05, 3, z * 0.05), 6);
  // камни в срезе
  { const r = rnd(4); for (let i = 0; i < 40; i++) { const x = lerp(-70, 60, r()), y = S0(x, 0) - lerp(1.6, 6, r()); if (Math.abs(y - yP(x)) < 0.8 && x > P0 - 1 && x < HX + 1) continue; add(blob(0.12 + r() * 0.2, i, 0.25, 1.3, 1.3, 0.8, 0.5), 'stone', x, y, 0.03, {cast: false}); } }

  // ── труба: задняя половина вдоль склона + стояки (пушка и насосная)
  const seg = (a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    const o = add(halfCyl(PR, L), 'pipeC', (A.x + B.x) / 2, (A.y + B.y) / 2, 0, {cast: false, mat: {side: THREE.DoubleSide}}); o.quaternion.copy(q);
    const i = add(halfCyl(PR - 0.04, L), 'pipeIn', (A.x + B.x) / 2, (A.y + B.y) / 2, 0, {cast: false, mat: {side: THREE.BackSide}}); i.quaternion.copy(q); };
  seg([P0, yP(P0), 0], [HX, yP(HX), 0]);
  seg([HX, yP(HX), 0], [HX, S0(HX, 0) + 0.02, 0]);
  seg([P0, yP(P0), 0], [P0, S0(P0, 0) + 0.02, 0]);
  // гидрант-колонка у пушки, шланг к пушке
  cyl(0.16, 0.16, 0.9, 'hydr', HX, S(HX, -0.6) + 0.4, -0.6, {seg: 12});
  cyl(0.2, 0.2, 0.1, 'hydr', HX, S(HX, -0.6) + 0.85, -0.6, {seg: 12});
  box(0.3, 0.08, 0.08, 'metal', HX, S(HX, -0.6) + 0.7, -0.6, {r: 0.02});
  // насосная у пруда
  { const g = new THREE.Group(); g.position.set(P0 - 0.5, S(P0, -4) + 0.02, -4.2); g.scale.setScalar(0.7); g.rotation.y = 0.15; scene.add(g); house(K, 0, -2.2, 2.2, {parent: g, snow: true}); }
  pipe([[P0, S0(P0, 0), 0.0], [P0, S(P0, -1.5) + 0.25, -0.6], [P0, S(P0, -1.5) + 0.25, -2.0]], 0.12, 'pipeC', {bend: 0.3});
  // пруд
  const water = add(new THREE.CircleGeometry(6.6, 40), 'water', PX, PL - 0.5, PZ, {rot: [-Math.PI / 2, 0, 0], cast: false, mat: {water: true, opacity: 0.88, smooth: true}}); water.renderOrder = 3;
  { const r = rnd(8); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + r() * 0.2, d = 7.6 + r() * 0.6; add(blob(0.35 + r() * 0.3, 70 + i, 0.25, 1.3, 1.2, 0.6, 1), 'stone', PX + d * Math.cos(a), S(PX + d * Math.cos(a), PZ + d * Math.sin(a)) + 0.05, PZ + d * Math.sin(a), {cast: false}); } }

  // ── пушка: салазки, мачта, вилка, бочка
  box(2.2, 0.25, 1.4, 'casing', GX, GY + 0.2, GZ, {r: 0.06, rot: [0, YAW, 0]});
  for (const s of [-1, 1]) box(2.6, 0.1, 0.14, 'metal', GX + SIDE[0] * 0.55 * s, GY + 0.06, GZ + SIDE[2] * 0.55 * s, {r: 0.04, rot: [0, YAW, 0]});
  box(0.8, 0.6, 0.7, 'motor', GX - DIR[0] * 0.5, GY + 0.62, GZ - DIR[2] * 0.5, {r: 0.05, rot: [0, YAW, 0]}); // компрессор
  cyl(0.11, 0.14, BH - 0.4, 'pole', GX, GY + 0.3 + (BH - 0.4) / 2, GZ, {seg: 10});
  for (const s of [-1, 1]) box(0.1, 0.9, 0.1, 'pole', BC[0] + SIDE[0] * (BR + 0.08) * s, BC[1] - 0.45, BC[2] + SIDE[2] * (BR + 0.08) * s, {r: 0.02, rot: [0, YAW, 0]});
  box(0.12, 0.1, 2 * BR + 0.3, 'pole', BC[0], BC[1] - 0.9, BC[2], {r: 0.02, rot: [0, YAW, 0]});
  pipe([[HX, S(HX, -0.6) + 0.6, -0.6], [HX + 0.5, GY + 0.08, -1.4], [GX - 0.3, GY + 0.3, GZ + 0.4], [GX, GY + 0.6, GZ + 0.15], [GX, BC[1] - 0.7, GZ + 0.15]], 0.06, 'hose', {bend: 0.4});
  const gun = new THREE.Group(); gun.position.set(...BC); gun.rotation.set(0, YAW, 0); scene.add(gun);
  const barrel = new THREE.Group(); barrel.rotation.z = TILT; gun.add(barrel);
  const tube = (r, L, back, role, side, parent) => add(halfCyl(r, L, 24, back), role, 0, 0, 0, {parent, rot: [0, 0, -Math.PI / 2], mat: {smooth: true, side}});
  tube(BR, 2 * BL, true, 'gunB', THREE.FrontSide, barrel); tube(BR - 0.04, 2 * BL, true, 'gunIn', THREE.BackSide, barrel);
  const lid = new THREE.Group(); barrel.add(lid);
  tube(BR, 2 * BL, false, 'gunB', THREE.FrontSide, lid); tube(BR - 0.04, 2 * BL, false, 'gunIn', THREE.BackSide, lid);
  for (const x of [-BL, BL]) { const t = add(new THREE.TorusGeometry(BR + 0.02, 0.05, 8, 32), 'ringC', x, 0, 0, {parent: barrel, rot: [0, Math.PI / 2, 0]}); }
  // красная полоса на крышке
  { const t = add(new THREE.TorusGeometry(BR + 0.015, 0.06, 6, 32, Math.PI), 'red', 0.2, 0, 0, {parent: lid, rot: [0, Math.PI / 2, 0]}); t.rotation.z = Math.PI / 2; }
  // мотор и винт
  cyl(0.24, 0.24, 0.55, 'motor', -0.62, 0, 0, {parent: barrel, rot: [0, 0, Math.PI / 2], seg: 16});
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4; box(0.06, BR - 0.25, 0.05, 'metal', -0.62, (0.24 + (BR - 0.24) / 2) * Math.cos(a), (0.24 + (BR - 0.24) / 2) * Math.sin(a), {parent: barrel, rot: [-a + Math.PI / 2, 0, 0], r: 0.01}); }
  const fan = new THREE.Group(); fan.position.set(-0.25, 0, 0); barrel.add(fan);
  add(new THREE.SphereGeometry(0.16, 14, 10), 'fanC', 0.04, 0, 0, {parent: fan}).scale.set(1.3, 1, 1);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, arm = new THREE.Group(); arm.rotation.x = a; fan.add(arm);
    box(0.03, BR - 0.22, 0.22, 'fanC', 0, 0.14 + (BR - 0.22) / 2, 0, {parent: arm, rot: [0, 0.55, 0], r: 0.012}); }
  // кольцо форсунок (на переднем торце) и центральная крестовина с соплами-зародышами
  const RN = 14, ringN = [];
  for (let i = 0; i < RN; i++) { const a = i / RN * Math.PI * 2; const m = cyl(0.035, 0.05, 0.16, 'ringC', BL + 0.08, (BR - 0.07) * Math.cos(a), (BR - 0.07) * Math.sin(a), {parent: barrel, rot: [0, 0, -Math.PI / 2], seg: 8}); ringN.push(a); }
  box(0.05, 2 * BR - 0.1, 0.06, 'metal', BL + 0.02, 0, 0, {parent: barrel, r: 0.015});
  box(0.05, 0.06, 2 * BR - 0.1, 'metal', BL + 0.02, 0, 0, {parent: barrel, r: 0.015});
  const nucM = []; for (const [y, z] of [[0, 0], [0.13, 0], [-0.13, 0], [0, 0.13], [0, -0.13]]) nucM.push(cyl(0.035, 0.055, 0.2, 'nucC', BL + 0.1, y, z, {parent: barrel, rot: [0, 0, -Math.PI / 2], seg: 8, mat: {emissive: true, ei: 0.0}}));
  const nucMat = nucM[0].material;

  // ── склон: фонари, канатка, ели, кафе внизу, облака
  const lamp = (x, z, light) => { const y = S(x, z); cyl(0.09, 0.12, 9, 'pole', x, y + 4.5, z, {seg: 8}); box(0.9, 0.35, 0.5, 'pole', x, y + 9.1, z, {r: 0.05});
    box(0.8, 0.08, 0.4, 'lampH', x, y + 8.9, z + 0.08, {r: 0.02, cast: false, mat: {emissive: true, ei: 1, win: true}});
    if (light) { const pl = new THREE.PointLight(0xffe2a8, 1, 36, 1.6); pl.userData.base = 30; pl.position.set(x, y + 8.4, z + 1); scene.add(pl); K.lamps.push(pl); } };
  lamp(-6, -1.6, true); lamp(-26, -1.6, false); lamp(14, -1.6, true); lamp(-16, -27, false); lamp(6, -27, false); lamp(26, -27, false);
  // канатка вдоль склона, z=-24
  const LZc = -24, pyl = [-40, -18, 2, 20, 40], HP = 8;
  for (const x of pyl) { const y = S(x, LZc); cyl(0.2, 0.3, HP, 'pole', x, y + HP / 2, LZc, {seg: 8}); box(0.3, 0.3, 3.4, 'pole', x, y + HP, LZc, {r: 0.04}); }
  for (const dz of [-1.5, 1.5]) { const A = new THREE.Vector3(-40, S0(-40, LZc) + HP + 0.1, LZc + dz), B = new THREE.Vector3(40, S0(40, LZc) + HP + 0.1, LZc + dz), L = A.distanceTo(B);
    const m = add(new THREE.CylinderGeometry(0.035, 0.035, L, 5), 'cable', 0, 0, 0, {cast: false}); m.position.copy(A.clone().add(B).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); }
  const chairs = []; for (let i = 0; i < 16; i++) { const g = new THREE.Group(); scene.add(g);
    box(0.05, 1.5, 0.05, 'metal', 0, -0.75, 0, {parent: g, r: 0.01}); box(1.0, 0.1, 0.5, 'chair', 0, -1.5, 0.1, {parent: g, r: 0.03}); box(1.0, 0.5, 0.08, 'chair', 0, -1.25, -0.15, {parent: g, r: 0.03});
    chairs.push({g, o: i / 8 % 1, dz: i < 8 ? 1.5 : -1.5}); }
  { const g = new THREE.Group(); const x = 30, z = -9; g.position.set(x, S(x, z) + 0.02, z); g.scale.setScalar(0.9); g.rotation.y = -0.2; scene.add(g); house(K, 0, -2.2, 2.2, {parent: g, snow: true}); }
  { const r = rnd(9); let n = 0; for (let i = 0; i < 1500 && n < 150; i++) { const x = lerp(-75, 65, r()), z = lerp(-2, -68, r());
    if (z > -21 && z < -2 && x > -32) continue; if (Math.abs(z - LZc) < 3.5) continue; if (Math.hypot(x - PX, z - PZ) < 10) continue; if (x > P0 - 5 && x < P0 + 4 && z > -8) continue;
    if (x > 24 && x < 36 && z > -15) continue;
    fir(x, S(x, z) - 0.1, z, 1.6 + r() * 1.3, true); n++; } }
  for (const [x, z, s] of [[-12, -1.0, 1.3], [-30, -0.8, 1.5], [22, -1.2, 1.4], [8, -0.9, 1.1]]) fir(x, S(x, z) - 0.1, z, s, true);
  const clouds = [cloud(sky, -30, 46, -110, 5, 51), cloud(sky, 25, 52, -120, 6, 52), cloud(sky, 60, 44, -100, 4, 53)];

  // ── струя: капли/льдинки по дуге (InstancedMesh, цвет меняется), сугроб
  const NP = 700, sp = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.06, 0), new THREE.MeshBasicMaterial({color: '#ffffff'}), NP);
  sp.frustumCulled = false; sp.renderOrder = 7; scene.add(sp);
  const PS = []; { const r = rnd(41); for (let i = 0; i < NP; i++) PS.push({o: r(), a: r() * Math.PI * 2, rr: Math.sqrt(r()), sp: lerp(0.85, 1.15, r()), sc: lerp(0.7, 1.4, r())}); }
  const cW = new THREE.Color('#5aa8ee'), cI = new THREE.Color('#f8fbff'), cT = new THREE.Color(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3();
  const D = 26, end = at(D); const yEnd = S(end[0], end[2]);
  const pileC = [end[0] + DIR[0] * 1.5, end[2] + DIR[2] * 1.5];
  const pile = add(blob(1, 88, 0.15, 1.2, 1.0, 0.35, 0.8), 'snow', pileC[0], S(pileC[0], pileC[1]) - 0.15, pileC[1], {cast: false});
  // зародыши из центральных сопел и морось из кольца — короткие, у среза
  const NN = 60, nucP = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.035, 0), new THREE.MeshBasicMaterial({color: '#ffffff'}), NN); nucP.frustumCulled = false; nucP.renderOrder = 8; scene.add(nucP);
  // снегопад (натуральный) — медленно
  const NF = 260, fall = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial({color: '#ffffff'}), NF); fall.frustumCulled = false; scene.add(fall);
  const FP = []; { const r = rnd(61); for (let i = 0; i < NF; i++) FP.push([lerp(-14, 30, r()), r(), lerp(-16, 3, r()), r()]); }
  // вода в трубе
  const dots = []; { const m = new THREE.MeshBasicMaterial({color: '#bfe4ff'}); for (let i = 0; i < 40; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), m); d.renderOrder = 8; scene.add(d); dots.push(d); } }
  const flowPath = new THREE.CurvePath(); for (const [a, b] of [[[P0, S0(P0, 0) - 0.1, -0.14], [P0, yP(P0), -0.14]], [[P0, yP(P0), -0.14], [HX, yP(HX), -0.14]], [[HX, yP(HX), -0.14], [HX, S0(HX, 0) - 0.1, -0.14]]]) flowPath.add(new THREE.LineCurve3(new THREE.Vector3(...a), new THREE.Vector3(...b)));

  // ── лупа: рамка, фон, капли, кристаллик, шарик, снежинка
  const lens = new THREE.Group(); lens.position.set(...LC); scene.add(lens);
  add(new THREE.TorusGeometry(1.45, 0.09, 10, 48), 'lensF', 0, 0, 0, {parent: lens, cast: false, mat: {smooth: true}});
  box(0.18, 1.3, 0.14, 'lensF', 0.95, -1.95, 0, {parent: lens, rot: [0, 0, 0.6], cast: false, r: 0.05});
  add(new THREE.CircleGeometry(1.42, 48), 'lensBg', 0, 0, -0.3, {parent: lens, cast: false, mat: {smooth: true, emissive: true, ei: 0.75}});
  const cr = new THREE.Group(); lens.add(cr); cr.position.z = 0.3;
  for (let i = 0; i < 3; i++) box(0.36, 0.05, 0.05, 'crys', 0, 0, 0, {parent: cr, rot: [0, 0, i * Math.PI / 3], cast: false, r: 0.01, mat: {emissive: true, ei: 0.25}});
  add(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 6), 'crys', 0, 0, 0, {parent: cr, rot: [Math.PI / 2, 0, 0], cast: false, mat: {emissive: true, ei: 0.25}});
  const dropM = new THREE.MeshStandardMaterial({color: '#4f9fe6', roughness: 0.25, flatShading: true});
  const drops = []; for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), dropM); m.position.z = 0.3; lens.add(m); drops.push(m); }
  const ballM = new THREE.MeshStandardMaterial({color: '#4f9fe6', roughness: 0.7, flatShading: true, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0});
  const ball = new THREE.Mesh(blob(0.42, 5, 0.12, 1.5), ballM); ball.position.z = 0.3; lens.add(ball);
  const flake = new THREE.Group(); flake.position.set(-0.5, 0, 0.3); lens.add(flake);
  for (let i = 0; i < 6; i++) { const arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 3; flake.add(arm);
    box(0.05, 0.5, 0.03, 'crys', 0, 0.25, 0, {parent: arm, cast: false, r: 0.01, mat: {emissive: true, ei: 0.25}});
    for (const [y, l] of [[0.22, 0.14], [0.36, 0.1]]) for (const s of [-1, 1]) box(0.035, l, 0.03, 'crys', s * l * 0.35, y + l * 0.35, 0, {parent: arm, rot: [0, 0, -s * 0.8], cast: false, r: 0.01, mat: {emissive: true, ei: 0.25}}); }

  const animate = (q) => {
    const t = q.t ?? 0, cut = q.cut ?? 0, fanS = q.fan ?? 1, spray = q.spray ?? 1, frz = q.frz ?? 1, ring = q.ring ?? 0, nuc = q.nuc ?? 0, flow = q.flow ?? 0;
    const k = sm(cut); const kf = sm((cut - 0.55) / 0.45); lid.visible = cut < 0.995; lid.position.set(0, 1.3 * k + 9 * kf * kf, 1.2 * k); lid.rotation.x = 0.0;
    fan.rotation.x = t * 14 * fanS;
    nucMat.emissiveIntensity = 0.9 * (q.glow ?? 0);
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    chairs.forEach((c) => { const u = ((c.o + t * 0.012 * (c.dz > 0 ? 1 : -1)) % 1 + 1) % 1, x = lerp(-38, 38, u); c.g.position.set(x, S0(x, LZc) + HP + 0.05 - 0.03 * x * 0 , LZc + c.dz); });
    // струя
    const st = sm(spray * 1.2);
    for (let i = 0; i < NP; i++) { const p = PS[i], u = ((p.o + t * 0.35 * p.sp) % 1 + 1) % 1, f = D * u;
      const yb = lerp(MZ[1], yEnd + 0.2, u * u) + 6.5 * u * (1 - u) * 1.15; const spread = 0.35 + 3.0 * u;
      const s = Math.cos(p.a) * p.rr * spread, w = Math.sin(p.a) * p.rr * spread * 0.6;
      V.set(MZ[0] + DIR[0] * f + SIDE[0] * s, yb + w, MZ[2] + DIR[2] * f + SIDE[2] * s);
      const vis = st * (u < 0.92 ? 1 : 1 - (u - 0.92) / 0.08) * sm(u / 0.04);
      Sc.setScalar(Math.max(0.001, vis * p.sc * (0.8 + 0.6 * u)));
      M4.compose(V, Q, Sc); sp.setMatrixAt(i, M4);
      const fr = frz * sm((u - 0.12) / 0.25); cT.copy(cW).lerp(cI, fr); sp.setColorAt(i, cT); }
    sp.instanceMatrix.needsUpdate = true; if (sp.instanceColor) sp.instanceColor.needsUpdate = true; sp.visible = st > 0.01;
    // зародыши: белые точки из центра, коротко
    for (let i = 0; i < NN; i++) { const u = ((i / NN + t * 0.9) % 1 + 1) % 1, a = i * 2.39, r = 0.05 + 0.25 * u;
      const P = at(BL + 0.2 + u * 1.6, Math.cos(a) * r, Math.sin(a) * r); V.set(...P);
      Sc.setScalar(Math.max(0.001, sm(nuc * 1.5) * (0.6 + 0.8 * u) * (1 - sm((u - 0.8) / 0.2)))); M4.compose(V, Q, Sc); nucP.setMatrixAt(i, M4); }
    nucP.instanceMatrix.needsUpdate = true; nucP.visible = nuc > 0.01;
    pile.scale.set(4 + 3 * (q.pile ?? 0.3), 0.2 + 2.2 * (q.pile ?? 0.3), 3 + 2.5 * (q.pile ?? 0.3));
    water.position.y = PL - 0.5 - 1.5 * (q.drain ?? 0); water.scale.setScalar(1 - 0.28 * (q.drain ?? 0));
    // снегопад
    const fl = q.fall ?? 0; for (let i = 0; i < NF; i++) { const p = FP[i], u = ((p[1] + t * 0.05 * (0.8 + 0.4 * p[3])) % 1 + 1) % 1, y = lerp(GY + 14, GY - 8, u);
      V.set(p[0] + 0.4 * Math.sin(t * 0.5 + i), y + -0.3 * p[0] * 0, p[2]); Sc.setScalar(Math.max(0.001, sm(fl * 1.3) * (y > S0(p[0], p[2]) ? 1 : 0))); M4.compose(V, Q, Sc); fall.setMatrixAt(i, M4); }
    fall.instanceMatrix.needsUpdate = true; fall.visible = fl > 0.01;
    dots.forEach((d, i) => { const u = ((i / dots.length + t * 0.05) % 1 + 1) % 1; d.position.copy(flowPath.getPointAt(u)); d.visible = flow > 0.02; d.scale.setScalar(Math.max(0.01, sm(flow * 2))); });
    // лупа: появление; mac: капли летят к кристаллу и налипают; cmp: шар вправо, снежинка слева
    const L = sm(q.lens ?? 0); lens.visible = L > 0.01; lens.scale.setScalar(Math.max(0.01, L));
    const mac = q.mac ?? 0, cmp = sm(q.cmp ?? 0), cry = sm(mac * 4);
    cr.scale.setScalar(Math.max(0.01, cry * (1 - sm((mac - 0.75) / 0.2)))); cr.rotation.z = t * 0.3;
    drops.forEach((d, i) => { const a = i / 3 * Math.PI * 2 + 0.5, gather = sm((mac - 0.3) / 0.45), r0 = 0.95; const r = lerp(r0, 0.15, gather);
      d.position.x = r * Math.cos(a); d.position.y = r * Math.sin(a); const dv = 1 - sm((mac - 0.68) / 0.14); d.visible = dv > 0.01 && (q.lens ?? 0) > 0; d.scale.setScalar(Math.max(0.01, (1 - 0.3 * gather) * dv)); });
    const bk = sm((mac - 0.62) / 0.2); ball.visible = bk > 0.01; ball.scale.setScalar(Math.max(0.01, bk)); ballM.color.copy(cW).lerp(cI, sm((mac - 0.8) / 0.2)); ballM.emissiveIntensity = 0.2 * sm((mac - 0.8) / 0.2);
    ball.position.x = 0.5 * cmp; ball.rotation.set(t * 0.2, t * 0.3, 0);
    flake.visible = cmp > 0.01; flake.scale.setScalar(Math.max(0.01, cmp)); flake.rotation.z = t * 0.15;
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
