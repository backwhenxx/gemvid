// @ts-nocheck
// Мир «Автобашни Фольксвагена» (09.12): стеклянный цилиндр 48 м, 20 этажей, машины по кругу носом к центру.
// Главная башня в начале координат, разрезана плоскостью z=0 (передняя половина снята). В центре — шахта с лифтом:
// платформа ездит вверх, поворачивается к ячейке, жёлтая тележка выкатывает машину. Под землёй (срез z=0) — тоннель:
// справа лента с завода (корпуса и 4 трубы ТЭЦ), слева — к центру выдачи. Вторая башня целиком, парк, город до горизонта.
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeKit, cutFace, hills, rnd, sm, lerp, hash3, vnoise} from '../kit';

export const NEAR = 1.0;
export function S(x, z) { return 0; }
const LAYERS = ['soil', 'clay', 'rock', 'deep'];
const BND = [(x) => 0, (x) => -0.7 - 0.15 * Math.sin(x * 0.21), (x) => -4.6 + 0.4 * Math.sin(x * 0.13), (x) => -8.5 + 0.5 * Math.sin(x * 0.09), () => -30];
const NL = 20, LH = 2.3, H = NL * LH, R = 11.5, RS = 5.9, RO = 11.1; // этажи, высота этажа, стекло, шахта, край плит
const SLOT = (k) => Math.PI + (k + 0.5) * Math.PI / 10; // 10 ячеек на задней половине этажа
const TL = 16, TK = 4, PK = 6, TA = SLOT(TK), PA = SLOT(PK), RC = 8.5; // целевая ячейка: этаж 16, угол
const TY = -2.75; // уровень ленты в тоннеле
export const lvY = (l) => l * LH + 0.04;
const T2 = [-34, -22]; // вторая башня
export const T = {
  lift: [0, lvY(8) + 1.0, -0.5], carLow: [0, lvY(3) + 1.2, -1.6], slots: [Math.cos(SLOT(7)) * RC, lvY(11) + 0.8, Math.sin(SLOT(7)) * RC], glass: [-8.5, 30, -7.5],
  target: [Math.cos(TA) * RC, lvY(TL) + 0.8, Math.sin(TA) * RC], cart: [0.6, lvY(TL) + 0.4, -0.6], belt: [16, TY + 0.9, -1.5],
  factory: [62, 9, -48], chimney: [76, 40, -70], tower2: [T2[0] + 8, 30, T2[1] + 6], pit: [0, TY + 0.8, -1.2], centre: [-44, 5, -9],
  plate: [-36, TY + 0.8, -0.6], tunnelL: [-24, TY + 0.9, -1.5], top: [0, H + 1.5, -6],
};
export const CAMS = {
  hook: {pos: [7, 22, 21], look: [0, 21, -3], fov: 42},
  hook2: {pos: [6, 25, 18], look: [0, 24.5, -3], fov: 42},
  wide: {pos: [10, 24, 84], look: [-8, 24, -12], fov: 42},
  cut: {pos: [5, 25, 64], look: [0, 23, -3], fov: 42},
  ring: {pos: [4, 27, 26], look: [-1, 25.5, -5], fov: 42},
  belt: {pos: [22, 0.6, 13], look: [22, -1.8, -1.5], fov: 42},
  pit: {pos: [6, 1.6, 16], look: [0, -1.0, -1.5], fov: 42},
  up0: {pos: [7, 5, 22], look: [0, 3, -2], fov: 42},
  up1: {pos: [7, lvY(TL) + 3, 22], look: [0, lvY(TL) + 1.5, -2], fov: 42},
  slot: {pos: [3.5, lvY(TL) + 3.6, 14], look: [-1.2, lvY(TL) + 1.0, -5], fov: 42},
  rec: {pos: [8, 30, 46], look: [0, 27, -3], fov: 42},
  base: {pos: [-9, 7, 36], look: [0, 11, -3], fov: 42},
  tunL: {pos: [-26, 1.2, 15], look: [-34, -1.8, -1.5], fov: 42},
  centre: {pos: [-30, 12, 60], look: [-26, 10, -12], fov: 42},
  end: {pos: [12, 26, 76], look: [-8, 24, -12], fov: 42},
  cover: {pos: [6, 24, 40], look: [0, 22, -3], fov: 42},
};

export function build(scene, sky) {
  const K = makeKit(scene, {soil: '#6e4e3a', clay: '#b9805a', rock: '#8a8f9e', deep: '#6d6775', pave: '#c9c3b6', lawn: '#8fbf63', asphalt: '#66686e',
    glassT: '#a9c9d8', glassB: '#8fb3c8', steel: '#cfd5dc', steelD: '#4a525e', slab: '#d9d4c8', slabCut: '#a8a296', concreteC: '#b9b3a8', tunnel: '#cfc8ba',
    beltC: '#3a3d44', liftC: '#59626e', cart: '#f2b630', plateW: '#fbf6ec', brickF: '#9a5a45', factory: '#b8bcc2', roofF: '#7d848e', chim: '#a3553f',
    cW: '#eeeeea', cS: '#b8bec6', cB: '#3d78b8', cR: '#c8473a', cK: '#34373e', cY: '#e8c34a', cG: '#5f8f6a', tyre: '#2e3038', glassDark: '#33415a', water: '#6fa8c8'});
  const {add, box, cyl, tree, cloud} = K;

  // ── земля: срез с тоннелем (лента с завода → шахта → к выдаче)
  cutFace(K, LAYERS, (k, x) => BND[k](x), -120, 120, [{x0: -46, x1: 64, y0: -3.6, y1: 0.01}], 0, 0.5);
  box(110, 0.3, 4.2, 'tunnel', 9, -3.75, -2.1, {r: 0.02, cast: false});
  box(110, 3.7, 0.3, 'tunnel', 9, -1.85, -4.2, {r: 0.02, cast: false});
  box(110, 0.6, 4.4, 'concreteC', 9, -0.3, -2.2, {r: 0.02, cast: false});
  for (let x = -40; x < 62; x += 6) box(0.7, 0.18, 0.2, 'plateW', x, -0.66, -3.9, {r: 0.02, cast: false, mat: {emissive: 1, ei: 0.6}});
  for (const [x0, x1] of [[-46, -3], [3, 64]]) box(x1 - x0, 0.22, 2.4, 'beltC', (x0 + x1) / 2, TY - 0.11, -1.6, {r: 0.03});
  for (let x = -44; x < 63; x += 1.2) if (Math.abs(x) > 3.3) cyl(0.12, 0.12, 2.5, 'steelD', x, TY - 0.32, -1.6, {seg: 6, rot: [Math.PI / 2, 0, 0], cast: false});
  // поверхность: газон, площадь, дорожки
  for (const [x0, x1, z1, role] of [[-120, -12, 0, 'lawn'], [12, 120, 0, 'lawn'], [-12, 12, -R - 0.6, 'pave']]) { const g = new THREE.PlaneGeometry(x1 - x0, 120 + z1); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z1 - 120) / 2); add(g, role, 0, 0, 0, {cast: false}); }
  for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(1.0, R + 0.6); g.rotateX(-Math.PI / 2); g.translate(0, 0, -(R + 0.6) / 2); add(g, 'pave', s * 12.5, 0, 0, {cast: false}); }
  box(80, 0.06, 2.6, 'pave', -10, 0.03, -16, {r: 0.01, cast: false});
  // пруд-лагуна (дно ниже воды на 0.4, вода на 0.05 выше газона)
  { const g = new THREE.CircleGeometry(9, 20); g.rotateX(-Math.PI / 2); add(g, 'water', 26, 0.06, -26, {cast: false, mat: {water: 1, opacity: 0.9}, ro: 2}); }

  // ── главная башня (задняя половина)
  const half = Math.PI; // thetaLength для цилиндров three (x = r sinθ, z = r cosθ): задняя половина θ ∈ [π/2, 3π/2]
  const glassM = {side: THREE.DoubleSide};
  add(new THREE.CylinderGeometry(R, R, H + 1.4, 40, 1, true, Math.PI / 2, half), 'glassT', 0, (H + 1.4) / 2, 0, {cast: false, mat: glassM});
  // плиты этажей — одна геометрия
  { const sh = new THREE.Shape(); sh.absarc(0, 0, RO, Math.PI, 2 * Math.PI, false); sh.absarc(0, 0, RS, 2 * Math.PI, Math.PI, true);
    const g0 = new THREE.ExtrudeGeometry(sh, {depth: 0.22, bevelEnabled: false, curveSegments: 20}); g0.rotateX(Math.PI / 2); // плоскость xy → xz, z<0
    const gs = []; for (let l = 0; l <= NL; l++) { const g = g0.clone(); g.translate(0, l * LH, 0); gs.push(g); } add(mergeGeometries(gs), 'slab', 0, 0, 0, {}); }
  // стойки: у шахты и у стекла, горизонтальные пояса на стекле изнутри
  for (let i = 0; i <= 10; i++) { const a = Math.PI + i * Math.PI / 10; if (i === 0 || i === 10) continue;
    box(0.28, H + 0.6, 0.28, 'steel', Math.cos(a) * (RS - 0.2), (H + 0.6) / 2 - 0.3, Math.sin(a) * (RS - 0.2), {r: 0.02});
    box(0.22, H + 1.4, 0.22, 'steel', Math.cos(a) * (R - 0.18), (H + 1.4) / 2, Math.sin(a) * (R - 0.18), {r: 0.02, cast: false}); }
  for (let l = 0; l <= NL; l++) add(new THREE.CylinderGeometry(R - 0.12, R - 0.12, 0.2, 40, 1, true, Math.PI / 2, half), 'steel', 0, l * LH + 0.25, 0, {cast: false, mat: glassM});
  // срезы стекла и плит на плоскости z=0 — торцевые рёбра
  for (const s of [-1, 1]) { box(0.5, H + 1.6, 0.4, 'steelD', s * R, (H + 1.6) / 2, -0.2, {r: 0.02}); box(0.4, H + 0.6, 0.4, 'steelD', s * RS, (H + 0.6) / 2, -0.2, {r: 0.02}); }
  // крыша: кольцо-корона и козырёк
  { const g = new THREE.CylinderGeometry(R + 0.4, R + 0.4, 1.2, 40, 1, true, Math.PI / 2, half); add(g, 'steelD', 0, H + 1.6, 0, {cast: false, mat: glassM}); }
  // мачта лифта в центре: 4 направляющие
  for (const [dx, dz] of [[-3.2, -3.2], [3.2, -3.2], [-3.2, -0.6], [3.2, -0.6]]) box(0.3, H + 2, 0.3, 'liftC', dx, (H + 2) / 2 + TY - 0.6, dz, {r: 0.02});

  // ── машины: части по цветам, всё сливаем в одну геометрию на цвет
  const COLS = ['cW', 'cS', 'cB', 'cR', 'cK', 'cW', 'cS', 'cY', 'cG', 'cB'];
  const parts = {}; const put = (role, g) => (parts[role] ||= []).push(g);
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  const carGeo = (col, M) => { // машина вдоль оси x, центр на полу
    const b = K.rbox(4.1, 0.7, 1.74, 0.16).clone(); b.translate(0, 0.58, 0); b.applyMatrix4(M); put(col, b.index ? b.toNonIndexed() : b);
    const c = K.rbox(2.2, 0.55, 1.5, 0.14).clone(); c.translate(-0.2, 1.18, 0); c.applyMatrix4(M); put('glassDark', c.index ? c.toNonIndexed() : c);
    for (const dx of [-1.3, 1.3]) for (const dz of [-0.8, 0.8]) { const w = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 10); w.rotateX(Math.PI / 2); w.translate(dx, 0.34, dz); w.applyMatrix4(M); put('tyre', w.toNonIndexed()); }
  };
  const norm = (g) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.deleteAttribute('normal'); return g; };
  const r = rnd(7);
  for (let l = 0; l < NL; l++) for (let k = 0; k < 10; k++) {
    if (l === TL && (k === TK || k === PK)) continue; if (hash3(l, k, 3) < 0.1) continue;
    const a = SLOT(k); e.set(0, -a + Math.PI, 0); q.setFromEuler(e); mtx.compose(new THREE.Vector3(Math.cos(a) * RC, lvY(l), Math.sin(a) * RC), q, one);
    carGeo(COLS[Math.floor(hash3(k, l, 9) * 10)], mtx);
  }
  // вторая башня — целиком, стекло непрозрачное с поясами этажей
  { const [x2, z2] = T2; cyl(R, R, H + 1.4, 'glassB', x2, (H + 1.4) / 2, z2, {seg: 40, cast: true});
    for (let l = 0; l <= NL; l++) cyl(R + 0.15, R + 0.15, 0.22, 'steel', x2, l * LH + 0.25, z2, {seg: 40, open: true, cast: false});
    for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10; box(0.22, H + 1.4, 0.22, 'steel', x2 + Math.cos(a) * (R + 0.12), (H + 1.4) / 2, z2 + Math.sin(a) * (R + 0.12), {r: 0.02, cast: false}); }
    cyl(R + 0.4, R + 0.4, 1.2, 'steelD', x2, H + 1.6, z2, {seg: 40}); cyl(R - 0.1, R - 0.1, 0.3, 'steel', x2, H + 1.45, z2, {seg: 40, cast: false}); }
  // центр выдачи: длинное стеклянное здание с навесом
  box(30, 8, 14, 'glassB', -50, 4, -12, {r: 0.05}); box(32, 0.6, 16, 'steel', -50, 8.3, -12, {r: 0.04});
  for (let i = 0; i < 9; i++) box(0.25, 8, 0.25, 'steel', -64 + i * 3.5, 4, -4.9, {r: 0.02, cast: false});
  box(10, 0.4, 6, 'steel', -40, 4.5, -2.2, {r: 0.03}); for (const x of [-44.5, -35.5]) box(0.3, 4.5, 0.3, 'steelD', x, 2.25, -0.4, {r: 0.02});
  // завод: корпуса, крытый мост-галерея, 4 трубы ТЭЦ
  for (const [x, z, w, d, h] of [[62, -50, 40, 24, 16], [104, -52, 40, 26, 18], [80, -82, 70, 20, 14]]) { box(w, h, d, 'factory', x, h / 2, z, {r: 0.05});
    for (let i = 0; i < Math.floor(w / 6); i++) box(4.5, 1.6, 0.3, 'glassDark', x - w / 2 + 3 + i * 6, h * 0.65, z + d / 2, {r: 0.02, cast: false});
    for (let i = 0; i < Math.floor(w / 8); i++) { const m = box(8, 0.5, d + 0.4, 'roofF', x - w / 2 + 4 + i * 8, h + 0.8, z, {r: 0.04}); m.rotation.z = 0.25; } }
  box(4, 3, 30, 'steel', 44, 6, -24, {r: 0.04}); for (const z of [-14, -34]) box(0.6, 6, 0.6, 'steelD', 44, 3, z, {r: 0.02});
  for (let i = 0; i < 4; i++) { const x = 66 + i * 9; cyl(2.0, 2.8, 70, 'chim', x, 35, -72, {seg: 12}); for (let k = 0; k < 3; k++) cyl(2.1 - k * 0.12, 2.1 - k * 0.12, 1.0, 'plateW', x, 50 + k * 8, -72, {seg: 12, cast: false}); }
  box(44, 18, 16, 'brickF', 79, 9, -72, {r: 0.05});
  // деревья и фонари по газону
  { let n = 0; for (let i = 0; i < 400 && n < 46; i++) { const x = lerp(-110, 110, r()), z = lerp(-4, -60, r());
      if (Math.hypot(x, z) < R + 4 || Math.hypot(x - T2[0], z - T2[1]) < R + 4 || (x < -32 && x > -68 && z > -22) || (x > 38 && z < -34) || Math.hypot(x - 26, z + 26) < 10.5 || (x > 40 && x < 48 && z < -8)) continue;
      tree(x, 0, z, 2.2 + r() * 1.6, 0.6 + r() * 0.3, 60 + n); n++; } }
  for (let x = -60; x < 40; x += 10) { cyl(0.08, 0.1, 4.2, 'steelD', x, 2.1, -14.5, {seg: 6}); box(0.6, 0.2, 0.3, 'steelD', x, 4.3, -14.5, {r: 0.03}); }
  // город до горизонта
  { const rr = rnd(21); let n = 0; for (let i = 0; i < 600 && n < 60; i++) { const x = lerp(-180, 180, rr()), z = lerp(-95, -170, rr()), w = 10 + rr() * 10, d = 10 + rr() * 8, h = 8 + rr() * 22;
      box(w, h, d, ['factory', 'concreteC', 'brickF', 'slab'][n % 4], x, h / 2, z, {r: 0.05}); n++; } }
  hills(K, 'hillFar', -150, -260, (x, z) => 2 + 14 * sm((-z - 150) / 70) * (0.55 + 0.45 * Math.sin(x * 0.03 + 1.5)) + 2 * vnoise(x * 0.05, 3, z * 0.05), 8);
  const clouds = [cloud(sky, -40, 78, -140, 6, 51), cloud(sky, 30, 86, -150, 6.5, 52), cloud(sky, 80, 72, -120, 5, 53), cloud(sky, -90, 82, -160, 6, 54)];

  // ── движущиеся: лифт (платформа + тележка + машина на ней), машины на ленте
  const lift = new THREE.Group(); scene.add(lift);
  box(5.0, 0.3, 2.6, 'liftC', 0, -0.15, 0, {parent: lift, r: 0.03}); for (const s of [-1, 1]) box(5.0, 0.12, 0.12, 'steelD', 0, 0.05, s * 1.25, {parent: lift, r: 0.01});
  const cartG = new THREE.Group(); lift.add(cartG); box(3.6, 0.22, 1.2, 'cart', 0, 0.06, 0, {parent: cartG, r: 0.03});
  const carMesh = (col, parent) => { const g = new THREE.Group(); parent.add(g);
    const b = box(4.1, 0.7, 1.74, col, 0, 0.58 + 0.17, 0, {parent: g, r: 0.16}); box(2.2, 0.55, 1.5, 'glassDark', -0.2, 1.35, 0, {parent: g, r: 0.14});
    for (const dx of [-1.3, 1.3]) for (const dz of [-0.8, 0.8]) cyl(0.34, 0.34, 0.24, 'tyre', dx, 0.51, dz, {parent: g, seg: 10, rot: [Math.PI / 2, 0, 0]});
    const pl = box(0.05, 0.22, 0.6, 'plateW', -2.08, 0.62, 0, {parent: g, r: 0.01, cast: false}); g.userData.plate = pl; return g; };
  const liftCar = carMesh('cB', cartG);
  const beltA = carMesh('cR', scene), beltB = carMesh('cS', scene), outCar = carMesh('cB', scene);
  const parkA = carMesh('cW', scene), parkB = carMesh('cB', scene);
  for (const [c, a] of [[parkA, PA], [parkB, TA]]) { c.position.set(Math.cos(a) * RC, lvY(TL) + 0.08, Math.sin(a) * RC); c.rotation.y = -(a - 2 * Math.PI); }
  for (const c of [beltA, beltB, parkA, parkB]) c.userData.plate.visible = false;
  for (const role of Object.keys(parts)) { const g = mergeGeometries(parts[role].map(norm)); g.computeVertexNormals(); add(g, role, 0, 0, 0, {}); }

  // q: ly — высота платформы (уровень, может быть −1.2 = приямок), la — угол платформы 0..1 (0 = вдоль x, 1 = к целевой ячейке),
  //    push 0..1 — тележка с машиной уезжает в ячейку, onLift 0/1 — машина на лифте, belt 0..1 — машины на ленте едут к шахте,
  //    out 0..1 — машина едет по тоннелю к выдаче, plate 0/1 — номер на ней, hlT 0..1 — подсветка целевой ячейки
  const tgt = add(new THREE.PlaneGeometry(4.4, 2.0).rotateX(-Math.PI / 2), 'cart', Math.cos(TA) * RC, TL * LH + 0.02, Math.sin(TA) * RC, {cast: false, rot: [0, 0, 0], mat: {water: 1, opacity: 0.6}, ro: 3});
  tgt.rotation.y = -TA + Math.PI;
  const animate = (q) => {
    const t = q.t; clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.4 + 0.1 * i); });
    const ly = q.ly ?? 8, la = q.la ?? 0, push = sm(q.push ?? 0), on = (q.onLift ?? 1) > 0.5;
    lift.position.set(0, ly < 0 ? lerp(lvY(0), TY + 0.02, Math.min(1, -ly / 1.2)) : lvY(ly), -1.6 * (1 - sm(la)));
    lift.rotation.y = -lerp(0, ((q.tk ?? TK) === PK ? PA : TA) - 2 * Math.PI, sm(la));
    parkA.visible = (q.pA ?? 0) > 0.5; parkB.visible = (q.pB ?? 0) > 0.5; // при la=0 платформа вдоль x (как лента)
    cartG.position.set(push * RC, 0.08, 0); liftCar.visible = on;
    // лента: две машины подъезжают к шахте
    const b = q.belt ?? 0, ld = sm(q.load ?? 0); beltA.position.set(ld > 0 ? lerp(6.5, 0, ld) : lerp(32, 6.5, b), ld > 0 ? lerp(TY - 0.15, TY + 0.10, ld) : TY - 0.15, -1.6); beltB.position.set(lerp(46, 18, b), TY - 0.15, -1.6);
    beltA.visible = !on && beltA.position.x < 63; beltB.visible = beltB.position.x < 63;
    const o = q.out ?? -1; outCar.visible = o >= 0; outCar.position.set(lerp(0, -40, sm(Math.max(0, o))), TY + lerp(0.10, -0.15, sm(Math.max(0, o) * 8)), -1.6); outCar.userData.plate.visible = (q.plate ?? 0) > 0.5;
    tgt.material.opacity = 0.65 * sm(q.hlT ?? 0); tgt.visible = (q.hlT ?? 0) > 0.01;
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
