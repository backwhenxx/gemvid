// @ts-nocheck
// Мир «Кессон Бруклинского моста» (05.12, манхэттенская башня, 1 ед. = 2 м). Мост идёт вдоль z (камера — со стороны Бруклина),
// Ист-Ривер течёт вдоль x. Срез z = 0 проходит по передней стенке кессона: камера кессона открыта спереди.
// Кессон 26 × 15.5 (52 × 31 м), камера 1.5 (3 м), крыша из брёвен 1.85 (3.7 м). Дно реки −6, кессон опускается до −12 (24 м),
// скала −16 (ещё 8 м). q: lower 0..1 (с поверхности на дно), d 0..1 (погружение в грунт), mason 0..1 (кладка до +3),
// air 0..1 (воздух выдавил воду), conc 0..1 (бетон), done 0..1 (башня до верха, настил, тросы), steam, lock (выдох шлюза),
// ruler 0..1 (линейка −24 м), rock 0..1 (пунктир скалы), gap 0..1 (мерка 8 м), cars 0/1.
import * as THREE from 'three';
import {makeKit, cutFace, hills, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 2;
const BED = -6, WL = 0, CW = 13, CZ = -15.5, CH = 2.4, RF = 1.85, CT = CH + RF, YF = 0.8 - CT, YB0 = BED, YB1 = -12, ROCK = -16;
const TX = 10.5, TZ0 = -13, TZ1 = -2.5, TZC = (TZ0 + TZ1) / 2, TOP0 = 3, DECK = 20.3, TOPF = 41.6, SHORE = -34, QY = 1.6;
const CX = [-9.3, -1.7, 1.7, 9.3]; // тросы
const cabY = (z) => 21.6 + 20.2 * ((z - 113) / 115.5) ** 2; // главный пролёт к Бруклину
export function S(x, z) {
  const r = sm((-z - 26) / 9);
  return lerp(BED + 0.18 * Math.sin(x * 0.3 + z * 0.2) + 0.12 * vnoise(x * 0.2, 1, z * 0.2), QY - 0.2, r);
}
const LV = [null, -8, -12.5, ROCK, -34];
const LAYERS = ['silt', 'sand', 'gravelS', 'rock'];
const bound = (k, x) => (k === 0 ? S(x, 0) : LV[k] + 0.15 * Math.sin(x * 0.5 + k * 1.7));
const ybOf = (q) => lerp(lerp(YF, YB0, sm(q.lower ?? 1)), YB1, sm(q.d ?? 0));
export const T = {
  box: [-7, -2.4, 0.05], edge: [12.4, -3.3, 0.05], roof: [-4, 0.0, 0.05], airIn: [-7, -4.6, -4.2], sandIn: [3.5, -5.8, -6],
  mason: [-3, 0.2, TZ1], r24: [14.4, -11.8, 0.06], lock: [7, 4.4, -4.7], rock: [-20, ROCK - 0.6, 0.05], sand: [-5, -13.7, 0.05],
  roofF: [-7, -8.7, 0.05], cable: [9.3, cabY(24), 24], tower: [-6, 26, TZ1], shaft: [3, 3.8, -9], gap: [14.4, -14, 0.06],
};
export const CAMS = {
  hook: {pos: [40, 32, 96], look: [0, 13, -8], fov: 40},
  hookB: {pos: [22, 3, 62], look: [0, -6, -6], fov: 40},
  float: {pos: [18, 4, 50], look: [0, -1.5, -7], fov: 40},
  bed: {pos: [16, -1, 46], look: [0, -4.5, -7], fov: 40},
  dig: {pos: [5, -4.2, 15], look: [-1, -5, -7], fov: 40},
  side: {pos: [24, 4, 62], look: [0, -4, -7], fov: 40},
  deep: {pos: [16, -6, 46], look: [1, -9.5, -7], fov: 40},
  lock: {pos: [16, 9, 26], look: [5, 4.2, -6], fov: 40},
  lock2: {pos: [22, 12, 40], look: [3, 3, -7], fov: 40},
  rock: {pos: [14, -9, 44], look: [0, -12.5, -6], fov: 40},
  wide: {pos: [42, 30, 100], look: [0, 13, -8], fov: 40},
  end: {pos: [48, 26, 108], look: [0, 12, -8], fov: 40},
  cover: {pos: [30, 22, 80], look: [0, 8, -8], fov: 40},
};

export function build(scene, sky) {
  const K = makeKit(scene, {silt: '#7d6a58', sand: '#e8cf98', gravelS: '#c4a77c', rock: '#7f86a3', stoneT: '#d8c9ae', stoneD: '#b4a389', stoneC: '#cbb999',
    woodL: '#b88654', woodD: '#8a5e3a', wallC: '#6e4a33', iron: '#4a4d55', ruler: '#f3ead2', dash: '#2f2b33', concC: '#b7b2a8',
    barge: '#6b4a3a', blueTruss: '#7d6f5e', yellowCab: '#f2c230', slateR: '#5f6b78', tug: '#c8483a', cable: '#5a5f68', deckC: '#6a6460', bld1: '#c9a487', bld2: '#a9aab4', bld3: '#d8cdbb', bld4: '#8f7f78', quay: '#9f978a'});
  const {add, box, cyl, tree, cloud, blob} = K;
  if (scene.fog) { scene.fog.near = 90; scene.fog.far = 320; }
  // срез: слои с вырезом под кессон
  const HB = YB1 - 0.3;
  cutFace(K, LAYERS, bound, -70, 70, [{x0: -CW, x1: CW, y0: HB, y1: 40}], 0, 0.25);
  // дно и манхэттенский берег — сетка с дырой под кессон
  { const xs = [], zs = []; for (let x = -70; x <= 70 + 1e-6; x += 0.5) xs.push(x); for (let z = 0; z >= -60 - 1e-6; z -= z > -18 ? 0.5 : 1.0) zs.push(z);
    const P = []; for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) P.push(xs[i], S(xs[i], zs[j]), zs[j]);
    const I = []; for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
      const mx = (xs[i] + xs[i + 1]) / 2, mz = (zs[j] + zs[j + 1]) / 2; if (Math.abs(mx) < CW && mz > CZ) continue;
      const a = j * xs.length + i, b = a + 1, c = a + xs.length, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const ng = g.toNonIndexed(); ng.computeVertexNormals(); add(ng, 'silt', 0, 0, 0, {cast: false}); }
  // набережная Манхэттена и земля за ней
  box(140, QY + 3, 1.0, 'quay', 0, (QY - 3) / 2, SHORE - 0.5, {r: 0.04});
  { const g = new THREE.PlaneGeometry(140, 70); g.rotateX(-Math.PI / 2); add(g, 'asphalt', 0, QY + 0.01, SHORE - 36, {cast: false}); }
  hills(K, 'hillFar', -150, -230, (x, z) => 2 + 8 * sm((-z - 150) / 60) * (0.55 + 0.45 * Math.sin(x * 0.04 + 2.5)), 8);
  // вода: гладь (renderOrder), вода на срезе
  const waterM = K.M('water', {water: 1, opacity: 0.82, smooth: true});
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(140, -SHORE + 0.4), waterM); m.geometry.rotateX(-Math.PI / 2); m.position.set(0, WL, SHORE / 2 - 0.2); m.renderOrder = 5; scene.add(m); }
  const cutW = new THREE.MeshBasicMaterial({color: '#4f8fbf', transparent: true, opacity: 0.8, depthWrite: false});
  { const P = []; for (let x = -70; x < 70; x += 0.25) { if (x + 0.125 > -CW && x + 0.125 < CW) continue; const b1 = S(x, 0), b2 = S(x + 0.25, 0); P.push(x, b1, 0, x + 0.25, b2, 0, x + 0.25, WL, 0, x, b1, 0, x + 0.25, WL, 0, x, WL, 0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const m = new THREE.Mesh(g, cutW); m.renderOrder = 6; scene.add(m); }
  const unitPlane = () => { const g = new THREE.PlaneGeometry(2 * CW, 1); g.translate(0, 0.5, 0); return g; };
  const wAbove = new THREE.Mesh(unitPlane(), cutW); wAbove.renderOrder = 6; scene.add(wAbove); // над крышей
  const wBelow = new THREE.Mesh(unitPlane(), cutW); wBelow.renderOrder = 6; scene.add(wBelow); // под плавающим кессоном
  // грунт на срезе под кессоном (заполнение выреза) и над крышей
  const fillSilt = add(unitPlane(), 'silt', 0, 0, 0, {cast: false, mat: {smooth: true}});
  const fillSand = add(unitPlane(), 'sand', 0, 0, 0, {cast: false, mat: {smooth: true}});
  const fillGrav = add(unitPlane(), 'gravelS', 0, 0, 0, {cast: false, mat: {smooth: true}});
  const mud = box(2 * CW - 0.04, 1, -CZ - 0.02, 'silt', 0, 0, CZ / 2 - 0.01, {r: 0.005, cast: false}); mud.geometry.translate(0, 0.5, 0);

  // ---- кессон (группа, y = низ режущей кромки)
  const cg = new THREE.Group(); scene.add(cg);
  const P = {parent: cg};
  // крыша: 6 слоёв брёвен разного тона
  for (let k = 0; k < 6; k++) box(2 * CW, RF / 6, -CZ, k % 2 ? 'woodD' : 'woodL', 0, CH + RF / 12 + k * RF / 6, CZ / 2, {parent: cg, r: 0.008});
  // боковые стенки-трапеции (вдоль z) и задняя
  { const sh = new THREE.Shape(); sh.moveTo(CW, 0); sh.lineTo(CW, CH); sh.lineTo(CW - 2, CH); sh.lineTo(CW - 0.4, 0); sh.closePath();
    for (const s of [-1, 1]) { const g = new THREE.ExtrudeGeometry(sh, {depth: -CZ, bevelEnabled: false}); g.translate(0, 0, CZ); if (s < 0) { g.scale(-1, 1, 1); g.computeVertexNormals(); } const m = add(g, 'wallC', 0, 0, 0, P); if (s < 0) m.material = K.M('wallC', {side: THREE.DoubleSide}); }
    const sb = new THREE.Shape(); sb.moveTo(0, 0); sb.lineTo(0, CH); sb.lineTo(2, CH); sb.lineTo(0.4, 0); sb.closePath();
    const g = new THREE.ExtrudeGeometry(sb, {depth: 2 * CW - 0.1, bevelEnabled: false}); g.rotateY(-Math.PI / 2); g.translate(CW - 0.05, 0, CZ); add(g, 'wallC', 0, 0, 0, P); }
  // железная оковка кромки
  for (const s of [-1, 1]) box(0.5, 0.14, -CZ, 'iron', s * (CW - 0.25), 0.07, CZ / 2, {parent: cg, r: 0.01});
  // пол камеры
  { const g = new THREE.PlaneGeometry(2 * CW - 0.8, -CZ - 0.4); g.rotateX(-Math.PI / 2); add(g, 'sand', 0, 0.02, CZ / 2 - 0.2, {parent: cg, cast: false}); }
  // кучи песка, тачки, лужи под водяными шахтами
  const r0 = rnd(11);
  for (let i = 0; i < 9; i++) { const x = lerp(-9.5, 9.5, r0()), z = lerp(-13, -2, r0()); if (Math.abs(Math.abs(x) - 3) < 1.6 && Math.abs(z + 9) < 1.6) continue; add(blob(0.5 + r0() * 0.4, i + 30, 0.25, 1.4, 1.3, 0.55, 1.1), 'sand', x, 0.12, z, P); }
  for (const [x, z, a] of [[-4.5, -4, 0.4], [5.8, -6.2, -0.7]]) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = a; cg.add(g);
    box(0.9, 0.35, 0.6, 'iron', 0, 0.45, 0, {parent: g, r: 0.05}); cyl(0.16, 0.16, 0.08, 'woodD', 0.55, 0.16, 0, {parent: g, rot: [Math.PI / 2, 0, 0], seg: 10});
    for (const dz of [-0.22, 0.22]) box(1.1, 0.05, 0.05, 'woodD', -0.35, 0.32, dz, {parent: g}); box(0.5, 0.15, 0.4, 'sand', 0, 0.68, 0, {parent: g, r: 0.06}); }
  for (const s of [-1, 1]) { const g = new THREE.CircleGeometry(1.1, 16); g.rotateX(-Math.PI / 2); add(g, 'water', s * 3, 0.05, -9, {parent: cg, cast: false, mat: {smooth: true}}); }
  // лампы под потолком
  const lampM = [];
  for (const x of [-8, -3.5, 1, 5.5, 9.5]) for (const z of [-4, -10]) { cyl(0.015, 0.015, 0.35, 'iron', x, CH - 0.17, z, {parent: cg, seg: 4, cast: false}); lampM.push(add(new THREE.SphereGeometry(0.13, 8, 6), 'lamp', x, CH - 0.4, z, {parent: cg, mat: {emissive: 1, win: 1, ei: 1.4}, cast: false})); }
  // вода внутри камеры (уходит, когда качают воздух)
  const inW = new THREE.Mesh(new THREE.BoxGeometry(2 * CW - 1.0, 1, -CZ - 0.6), new THREE.MeshBasicMaterial({color: '#4f8fbf', transparent: true, opacity: 0.55, depthWrite: false}));
  inW.geometry.translate(0, 0.5, CZ / 2 - 0.35); inW.renderOrder = 7; cg.add(inW);
  // бетон
  const conc = box(2 * CW - 1.0, 1, -CZ - 0.5, 'concC', 0, 0, CZ / 2 - 0.3, {parent: cg, r: 0.01}); conc.geometry.translate(0, 0.5, 0);

  // ---- кладка башни (растёт от крыши) и шахты
  const CRS = 0.9, courses = []; for (let k = 0; k < 13; k++) { const m = box(2 * TX, CRS, TZ1 - TZ0, k % 2 ? 'stoneC' : 'stoneT', 0, 0, TZC, {r: 0.07}); m.geometry.translate(0, CRS / 2, 0); courses.push(m); }
  const masCap = box(2 * TX + 0.3, 0.3, TZ1 - TZ0 + 0.3, 'stoneD', 0, 0, TZC, {r: 0.03});
  const shafts = [];
  for (const [x, z, r, kind] of [[-7, -5.5, 0.55, 'air'], [7, -5.5, 0.55, 'air'], [-3, -9, 0.75, 'wat'], [3, -9, 0.75, 'wat']]) {
    const m = cyl(r, r, 1, 'iron', x, 0, z, {seg: 12}); m.geometry.translate(0, 0.5, 0);
    const top = new THREE.Group(); scene.add(top);
    if (kind === 'air') { cyl(0.85, 0.85, 1.4, 'casing', 0, 0.7, 0, {parent: top, seg: 14}); cyl(0.95, 0.95, 0.12, 'iron', 0, 1.46, 0, {parent: top, seg: 14}); box(0.5, 0.8, 0.1, 'door', 0.0, 0.6, 0.86, {parent: top}); }
    else { for (const s of [-1, 1]) { const l = cyl(0.06, 0.06, 2.4, 'woodD', s * 0.7, 1.1, 0, {parent: top, seg: 5}); l.rotation.z = s * 0.28; } cyl(0.05, 0.05, 1.6, 'woodD', 0, 2.25, 0, {parent: top, rot: [0, 0, Math.PI / 2], seg: 5}); }
    const bucket = kind === 'wat' ? (() => { const b = new THREE.Group(); top.add(b); cyl(0.4, 0.3, 0.5, 'bucket', 0, 0, 0, {parent: b, seg: 10}); add(blob(0.32, 7, 0.2, 1.4, 1, 0.5, 1), 'sand', 0, 0.25, 0, {parent: b}); cyl(0.012, 0.012, 2, 'rope', 0, 1.1, 0, {parent: b, seg: 3, cast: false}); return b; })() : null;
    shafts.push({m, top, kind, bucket, x, z});
  }
  // выдох шлюза
  const puffs = [K.smoke(-7, TOP0 + 2.1, -5.5, 5, 0.8), K.smoke(7, TOP0 + 2.1, -5.5, 5, 0.8)];
  // деррик на кладке
  const der = new THREE.Group(); scene.add(der);
  { cyl(0.1, 0.12, 6, 'woodD', -6, 3, -10.5, {parent: der, seg: 6}); const boom = new THREE.Group(); boom.position.set(-6, 0.6, -10.5); der.add(boom); const bm = cyl(0.08, 0.08, 6.5, 'woodD', 0, 3.1, 0, {parent: boom, seg: 6}); boom.rotation.z = -0.95;
    der.userData.boom = boom; const blk = new THREE.Group(); der.add(blk); box(1.6, 0.8, 1.0, 'stoneT', 0, 0, 0, {parent: blk, r: 0.04}); der.userData.blk = blk;
    const rope = cyl(0.015, 0.015, 1, 'rope', 0, 0, 0, {parent: der, seg: 3, cast: false}); rope.geometry.translate(0, 0.5, 0); der.userData.rope = rope; }

  // ---- верх башни: ствол, арочная часть, карниз, верх
  const up = new THREE.Group(); up.position.y = TOP0; scene.add(up);
  const U = {parent: up};
  box(2 * TX, 17 - TOP0, TZ1 - TZ0, 'stoneT', 0, (17 - TOP0) / 2, TZC, {parent: up, r: 0.03});
  { const sh = new THREE.Shape(); sh.moveTo(-TX, 0); sh.lineTo(TX, 0); sh.lineTo(TX, 16); sh.lineTo(-TX, 16); sh.closePath();
    for (const cx of [-5.3, 5.3]) { const h = new THREE.Path(); const w = 2.8, y0 = DECK - 0.3 - 17, yS = 8.5, yT = 11.4; h.moveTo(cx - w, y0); h.lineTo(cx + w, y0); h.lineTo(cx + w, yS);
      for (let i = 1; i <= 8; i++) { const a = i / 8; h.lineTo(cx + w * (1 - a) * (1 - 0.35 * a), yS + (yT - yS) * Math.sin(a * Math.PI / 2)); }
      for (let i = 1; i <= 8; i++) { const a = 1 - i / 8; h.lineTo(cx - w * (1 - a) * (1 - 0.35 * a), yS + (yT - yS) * Math.sin(a * Math.PI / 2)); } h.lineTo(cx - w, y0); sh.holes.push(h); }
    const g = new THREE.ExtrudeGeometry(sh, {depth: TZ1 - TZ0, bevelEnabled: false}); g.translate(0, 17 - TOP0, TZ0); add(g, 'stoneT', 0, 0, 0, U); }
  box(2 * TX + 0.6, 0.5, TZ1 - TZ0 + 0.6, 'stoneD', 0, 33.25 - TOP0, TZC, {parent: up, r: 0.04});
  box(2 * TX - 0.4, TOPF - 33.5, TZ1 - TZ0 - 0.4, 'stoneT', 0, (33.5 + TOPF) / 2 - TOP0, TZC, {parent: up, r: 0.03});
  box(2 * TX + 0.2, 0.4, TZ1 - TZ0 + 0.2, 'stoneD', 0, TOPF + 0.2 - TOP0, TZC, {parent: up, r: 0.04});
  // глухие арочки на верхней части (выступают на 0.2)
  for (const cx of [-6.5, -2.2, 2.2, 6.5]) { box(2.2, 4.2, 0.2, 'stoneD', cx, 37.3 - TOP0, TZ1 + 0.1, {parent: up, r: 0.02}); }
  for (const x of CX) box(1.4, 0.9, 1.6, 'iron', x, TOPF + 0.85 - TOP0, TZC, {parent: up, r: 0.06}); // сёдла
  // ---- настил (две проезжие части сквозь арки) и тросы
  const deckF = new THREE.Group(); deckF.position.z = TZ1; scene.add(deckF); // к Бруклину (вдоль +z)
  const deckB = new THREE.Group(); deckB.position.z = TZ0; scene.add(deckB); // к Манхэттену (вдоль −z)
  for (const s of [-1, 1]) {
    box(5.4, 0.3, 160, 'deckC', s * 5.3, DECK, 80, {parent: deckF, r: 0.02});
    box(5.4, 0.3, 90, 'deckC', s * 5.3, DECK, -45, {parent: deckB, r: 0.02});
    for (const x of [s * 1.7, s * 9.3]) { box(0.35, 1.3, 159, 'blueTruss', x, DECK - 0.35, 80.5, {parent: deckF, r: 0.02}); box(0.35, 1.3, 89, 'blueTruss', x, DECK - 0.35, -45.5, {parent: deckB, r: 0.02}); }
    for (let z = 4; z < 160; z += 4) box(7.9, 0.25, 0.3, 'iron', s * 5.5, DECK - 0.7, z, {parent: deckF});
  }
  const deckMid = []; for (const s of [-1, 1]) deckMid.push(box(5.4, 0.3, TZ1 - TZ0 + 0.1, 'deckC', s * 5.3, DECK, TZC, {r: 0.02}));
  const cables = [];
  for (const x of CX) {
    const pF = []; for (let z = TZ1; z <= 113; z += 2.5) pF.push(new THREE.Vector3(x, cabY(z), z));
    const gF = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pF), 80, 0.22, 6, false); const mF = add(gF, 'cable', 0, 0, 0, {cast: false});
    const pB = []; for (let z = TZ0; z >= -80; z -= 2.5) { const u = (TZ0 - z) / (TZ0 + 80); pB.push(new THREE.Vector3(x, lerp(TOPF + 0.2, 24, u) - 7 * Math.sin(u * Math.PI) * 0.6, z)); }
    const gB = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pB), 50, 0.22, 6, false); const mB = add(gB, 'cable', 0, 0, 0, {cast: false});
    cables.push(mF, mB);
  }
  const susp = [];
  for (const x of CX) for (let z = TZ1 + 3; z < 112; z += 6) { const h = cabY(z) - DECK - 0.3; if (h < 0.4) continue; const m = cyl(0.05, 0.05, h, 'cable', x, DECK + 0.3 + h / 2, z, {seg: 4, cast: false}); susp.push({m, z}); }
  // анкерная опора на Манхэттене (в дымке)
  box(24, 26, 16, 'stoneT', 0, 13, -88, {r: 0.05});
  // машины
  const carsG = []; for (let i = 0; i < 8; i++) { const c = new THREE.Group(); scene.add(c); box(1.9, 0.75, 0.95, ['white', 'carBody', 'tug', 'yellowCab', 'white', 'glassDark', 'yellowCab', 'carBody'][i], 0, 0.55, 0, {parent: c, r: 0.12}); box(1.1, 0.5, 0.85, 'glassDark', -0.1, 1.05, 0, {parent: c, r: 0.1}); c.rotation.y = Math.PI / 2; carsG.push(c); }

  // ---- Манхэттен: компрессорная с трубой, склады, небоскрёбы
  const EX = -22, EZ = SHORE - 5;
  box(8, 4, 5, 'brick', EX, QY + 2, EZ, {r: 0.04});
  { const sh = new THREE.Shape(); sh.moveTo(-4.3, 0); sh.lineTo(4.3, 0); sh.lineTo(0, 1.8); sh.closePath(); add(new THREE.ExtrudeGeometry(sh, {depth: 5.4, bevelEnabled: false}), 'slateR', EX, QY + 4, EZ - 2.7, {}); }
  for (let i = 0; i < 3; i++) box(1.1, 1.6, 0.16, 'glass', EX - 2.6 + i * 2.6, QY + 2.1, EZ + 2.55, {mat: {emissive: 1, win: 1, ei: 0.6}, cast: false});
  cyl(0.5, 0.7, 10, 'brick', EX + 2.6, QY + 5, EZ - 1, {seg: 10});
  const steam = K.smoke(EX + 2.6, QY + 10.4, EZ - 1, 7, 1.6);
  // воздуховод: от компрессорной по набережной и по воде к шахте
  K.pipe([[EX + 4, QY + 0.5, EZ + 2.6], [EX + 4, QY + 0.5, SHORE + 0.5], [EX + 4.5, 0.25, SHORE + 2], [-9, 0.25, -14.5], [-7.4, 0.25, -12]], 0.18, 'hose', {});
  const r1 = rnd(5);
  const winTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 128); g.fillStyle = '#6b7288';
    for (let y = 4; y < 128; y += 8) for (let x = 4; x < 64; x += 8) g.fillRect(x, y, 4, 5); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })();
  const bmats = ['#c9a487', '#a9aab4', '#d8cdbb', '#8f7f78', '#b9b1a4'].map((col) => new THREE.MeshStandardMaterial({color: col, map: winTex, roughness: 1, flatShading: true}));
  const bld = (x, z, w, d, h, k) => { const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const f = Math.floor(i / 4); const sx = f < 2 ? d : w; uv.setXY(i, uv.getX(i) * sx / 4, uv.getY(i) * h / 8); } g.translate(x, QY + h / 2, z);
    const m = new THREE.Mesh(g, bmats[k % 5]); m.castShadow = false; m.receiveShadow = true; scene.add(m); return m; };
  for (let i = 0, n = 0; i < 200 && n < 46; i++) {
    const x = lerp(-80, 80, r1()), z = lerp(-44, -125, r1()); if (Math.abs(x) < 16 && z > -100) continue;
    const near = z > -60, h = near ? 4 + r1() * 6 : 10 + r1() * 34 * (1 - Math.abs(x) / 120), w = 4 + r1() * 5, d = 4 + r1() * 5;
    bld(x, z, w, d, h, n); box(w + 0.3, 0.3, d + 0.3, 'stoneD', x, QY + h + 0.15, z, {r: 0.02, cast: false});
    if (h > 14) { bld(x, z, w * 0.65, d * 0.65, h + 5 + r1() * 6, n + 1); }
    if (near || r1() < 0.4) { cyl(0.6, 0.6, 1.1, 'woodD', x + w * 0.2, QY + h + 0.85, z, {seg: 8, cast: false}); add(new THREE.ConeGeometry(0.7, 0.5, 8), 'woodD', x + w * 0.2, QY + h + 1.65, z, {cast: false}); for (const a of [0, 2.1, 4.2]) cyl(0.04, 0.04, 0.6, 'iron', x + w * 0.2 + 0.5 * Math.cos(a), QY + h + 0.3, z + 0.5 * Math.sin(a), {seg: 3, cast: false}); }
    n++;
  }
  // шпиль-небоскрёб вдали
  bld(-28, -118, 9, 9, 52, 2); bld(-28, -118, 6, 6, 62, 2); add(new THREE.ConeGeometry(2.2, 9, 4), 'stoneD', -28, QY + 66.5, -118, {rot: [0, Math.PI / 4, 0], cast: false});
  for (const [x, z] of [[-40, -38], [-34, -38.5], [30, -38], [38, -39], [46, -38.4]]) tree(x, QY, z, 1.0, 0.8, Math.round(x * 3 + 500));
  // баржа с песком и буксир
  const barge = new THREE.Group(); barge.position.set(17.5, 0, -9); scene.add(barge);
  box(4, 1.0, 8, 'barge', 0, 0.1, 0, {parent: barge, r: 0.06}); const pile = add(blob(1.6, 21, 0.2, 1.3, 1.1, 0.5, 2.2), 'sand', 0, 0.6, 0, {parent: barge});
  const tug = new THREE.Group(); scene.add(tug);
  { box(2.2, 0.9, 4.2, 'tug', 0, 0.2, 0, {parent: tug, r: 0.15}); box(1.6, 1.1, 1.8, 'white', 0, 1.1, -0.2, {parent: tug, r: 0.06}); cyl(0.25, 0.28, 1.4, 'dash', 0, 2.1, 0.3, {parent: tug, seg: 8}); }
  // пузыри у кромки на срезе
  const bubbles = []; for (let i = 0; i < 8; i++) bubbles.push(add(new THREE.SphereGeometry(0.16 + 0.06 * (i % 3), 8, 6), 'cloud', 0, 0, 0.35, {cast: false, recv: false}));
  // линейка глубины и мерка до скалы, пунктир скалы
  const ruler = box(0.16, 1, 0.06, 'ruler', 14.4, 0, 0.06, {cast: false, r: 0.005}); ruler.geometry.translate(0, -0.5, 0);
  const ticks = []; for (let k = 1; k <= 6; k++) ticks.push(box(0.5, 0.08, 0.06, 'ruler', 14.4, -2 * k, 0.07, {cast: false, r: 0.005}));
  const gapBar = box(0.16, ROCK - YB1, 0.06, 'ruler', 14.4, (ROCK + YB1) / 2, 0.06, {cast: false, r: 0.005}); const gapT = [box(0.7, 0.1, 0.06, 'ruler', 14.4, YB1, 0.07, {cast: false}), box(0.7, 0.1, 0.06, 'ruler', 14.4, ROCK, 0.07, {cast: false})];
  const dashes = []; for (let x = -68; x < 68; x += 1.6) dashes.push({m: box(0.9, 0.14, 0.05, 'dash', x, ROCK + 0.15 * Math.sin(x * 0.5 + 3 * 1.7), 0.05, {cast: false, r: 0.01}), x});
  { const r = rnd(23); for (let i = 0, n = 0; i < 600 && n < 150; i++) { const x = lerp(-60, 60, r()), y = lerp(-30, -6.6, r()); if (Math.abs(x) < CW + 0.6 && y > HB - 0.6) continue; if (y > bound(0, x) - 0.4) continue;
    const k = y > -8 ? 'woodD' : y > -12.5 ? 'gravel' : y > ROCK ? 'pebble' : 'deep'; const s = y < ROCK ? 0.35 + r() * 0.5 : 0.12 + r() * 0.2; add(blob(s, i, 0.3, 1.5, 1.3, 0.8, 0.3, 0), k, x, y, 0.02, {cast: false}); n++; } }
  const clouds = [cloud(sky, -30, 34, -90, 4.0, 51), cloud(sky, 22, 40, -110, 4.6, 52), cloud(sky, 50, 30, -80, 3.0, 53), cloud(sky, -60, 42, -120, 3.6, 54)];

  const animate = (q) => {
    const t = q.t, yb = ybOf(q), roofTop = yb + CT, mason = sm(q.mason ?? 0), air = sm(q.air ?? 1), cc = sm(q.conc ?? 0), dn = sm(q.done ?? 0);
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    cg.position.y = yb;
    // вода и грунт на срезе
    const wa0 = Math.max(roofTop, BED), wah = WL - wa0; wAbove.visible = wah > 0.02; wAbove.position.set(0, wa0, 0); wAbove.scale.y = Math.max(wah, 0.01);
    const wbh = yb - BED; wBelow.visible = wbh > 0.02; wBelow.position.set(0, BED, 0); wBelow.scale.y = Math.max(wbh, 0.01);
    const top = Math.min(yb, BED);
    const seg = (m, a, b) => { const h = b - a; m.visible = h > 0.01; m.position.set(0, a, 0); m.scale.y = Math.max(h, 0.01); };
    seg(fillSilt, Math.max(-8, HB), Math.min(top, BED)); seg(fillSand, Math.max(-12.5, HB), Math.min(top, -8)); seg(fillGrav, HB, Math.min(top, -12.5));
    const mdh = BED - roofTop; mud.visible = mdh > 0.02; mud.position.y = roofTop; mud.scale.y = Math.max(mdh, 0.01);
    // вода внутри камеры: уровень от потолка (воздуха нет) к полу
    const lvl = Math.min(lerp(CH, 0, air), WL - yb); inW.visible = lvl > 0.03; inW.scale.y = Math.max(lvl, 0.01);
    conc.visible = cc > 0.01; conc.scale.y = Math.max(cc * CH, 0.01);
    lampM.forEach((m) => { m.visible = cc < 0.6 && air > 0.3; });
    // кладка
    const masTop = roofTop + lerp(0, TOP0 - (YB1 + CT), mason) * 1.0, mH = Math.max(masTop - roofTop, 0.01);
    const mTop = mason > 0.999 && (q.d ?? 0) > 0.999 ? TOP0 : masTop;
    const mh = mTop - roofTop; courses.forEach((m, k) => { const f = (mh - k * CRS) / CRS; m.visible = f > 0.01; m.position.y = roofTop + k * CRS; m.scale.y = Math.max(0.01, Math.min(1, f)); });
    masCap.position.y = mTop - 0.12; masCap.visible = mh > 0.3 && dn < 0.02;
    up.visible = dn > 0.003; up.scale.y = Math.max(dn, 0.003);
    shafts.forEach((s) => {
      const y0 = yb + CH - 0.02, y1 = Math.max(mTop, roofTop) + (s.kind === 'air' ? 0.6 : 0.3);
      s.m.position.y = s.kind === 'wat' ? yb + 0.04 : y0; s.m.scale.y = y1 - s.m.position.y;
      s.top.position.set(s.x, y1, s.z); s.top.visible = dn < 0.02 && mTop > WL - 0.5 && cc < 0.5;
      s.m.visible = cc < 0.98 || dn < 0.02;
      if (s.bucket) { const u = ((t * 0.35 + (s.x > 0 ? 0.5 : 0)) % 1); s.bucket.position.y = 0.25 + 1.4 * Math.sin(u * Math.PI); s.bucket.visible = mTop > WL; }
    });
    puffs.forEach((f) => { f(t, sm(q.lock ?? 0)); });
    // деррик
    der.visible = mason > 0.02 && dn < 0.02 && mTop > WL - 1.5; der.position.y = mTop;
    { const ph = (t * 0.25) % 1, b = der.userData.boom; b.rotation.y = 0.6 * Math.sin(t * 0.4); const tipX = -6 + Math.sin(0.95) * 6.5 * Math.cos(b.rotation.y), tipZ = -10.5 - Math.sin(0.95) * 6.5 * Math.sin(b.rotation.y), tipY = 0.6 + Math.cos(0.95) * 6.5;
      const hy = 0.4 + 2.2 * (0.5 + 0.5 * Math.cos(ph * Math.PI * 2)); der.userData.blk.position.set(tipX, hy, tipZ); der.userData.rope.position.set(tipX, hy + 0.4, tipZ); der.userData.rope.scale.y = Math.max(tipY - hy - 0.4, 0.05); }
    // верх: настил и тросы
    const dk = sm((dn - 0.55) / 0.35), cb = sm((dn - 0.7) / 0.3);
    deckF.visible = deckB.visible = dk > 0.01; deckF.scale.z = Math.max(dk, 0.01); deckB.scale.z = Math.max(dk, 0.01); deckMid.forEach((m) => { m.visible = dk > 0.01; });
    cables.forEach((m) => { m.visible = cb > 0.01; const n = m.geometry.index.count; m.geometry.setDrawRange(0, Math.floor(n * cb / 6) * 6); });
    susp.forEach(({m, z}) => { m.visible = cb > 0.01 && (z - TZ1) / 116 < cb; });
    const busy = (q.cars ?? 0) > 0.5 && dk > 0.99;
    carsG.forEach((c, i) => { const dir = i % 2 ? -1 : 1, u = ((t * 0.018 + i * 0.137) % 1 + 1) % 1; c.position.set((i % 4 < 2 ? -1 : 1) * (dir > 0 ? 4.0 : 6.6), DECK + 0.15, dir > 0 ? lerp(110, -40, u) : lerp(-40, 110, u)); c.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2; c.visible = busy; });
    steam(t, q.steam ?? 1);
    barge.position.y = 0.05 + 0.04 * Math.sin(t * 1.1); pile.scale.setScalar(0.5 + 0.6 * Math.min(1, mason + (q.d ?? 0) * 0.3));
    { const u = ((t * 0.012) % 1 + 1) % 1; tug.position.set(lerp(-60, 60, u), 0.05, -24); tug.rotation.y = Math.PI / 2; }
    // пузыри: из-под кромки, пока качают воздух в погружённый кессон
    const bon = (q.air ?? 1) > 0.05 && (q.air ?? 1) < 0.999 && (q.lower ?? 1) > 0.9 ? 1 : (q.bub ?? 0);
    bubbles.forEach((m, i) => { const u = ((t * 0.45 + i / 8) % 1 + 1) % 1, side = i % 2 ? 1 : -1, y0 = yb + 0.2; m.position.set(side * (CW + 0.5 + 0.4 * Math.sin(i * 3 + t)), lerp(y0, WL - 0.15, u), 0.35); m.visible = bon > 0.5 && u < 0.97; });
    // линейка
    const rl = sm(q.ruler ?? 0); ruler.visible = rl > 0.01; ruler.scale.y = Math.max(rl * (WL - yb), 0.01); ticks.forEach((m, k) => { m.visible = rl > 0.01 && -2 * (k + 1) > -rl * (WL - yb); });
    const rk = q.rock ?? 0; dashes.forEach(({m, x}) => { m.visible = rk > 0.01 && (x + 68) / 136 < rk; });
    const gp = sm(q.gap ?? 0); gapBar.visible = gp > 0.01; gapBar.scale.y = Math.max(gp, 0.01); gapBar.position.y = YB1 + (ROCK - YB1) * gp / 2; gapT.forEach((m, i) => { m.visible = gp > 0.01 && (i === 0 || gp > 0.98); });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
