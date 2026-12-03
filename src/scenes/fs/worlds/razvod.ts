// @ts-nocheck
// Мир «Как устроен разводной мост» (03.12, Тауэрский мост, 1 ед. = 4 м): Темза поперёк кадра (течёт вдоль z), срез спереди
// по дну реки и по опорам. В опорах — камеры ниже уровня воды (открыты на срезе): хвост крыла с противовесом, ось, зубчатый
// сектор и шестерня. Над опорами башни, верхние галереи, цепи боковых пролётов. На левом берегу — машинный зал с трубой и
// двумя гидроаккумуляторами. q: open (0..1 → 0..86°), aL/aR — отдельные углы в градусах (для автобуса), ship 0..1, bus 0..1,
// steam 0..1, glow 0..1 (подсветка противовеса), cars 0/1.
import * as THREE from 'three';
import {makeKit, cutFace, hills, rnd, sm, lerp, vnoise, house} from '../kit';

const ZB = -3.2, DY = 2.6, PY = DY - 1.0, PX = 9, WL = 0, BANK = 24;
export const NEAR = 2;
export function S(x, z) {
  const r = sm((Math.abs(x) - 21.5) / 2.5);
  return lerp(-4.2 + 0.25 * Math.sin(x * 0.4 + z * 0.1), DY - 0.15, r) + 0.15 * vnoise(x * 0.2, 1, z * 0.2) * r;
}
const LV = [null, -5.2, -7.5, -11, -30];
const LAYERS = ['soil', 'clay', 'sand', 'rock'];
const bound = (k, x) => (k === 0 ? Math.min(S(x, 0), DY - 0.15) : Math.min(S(x, 0) - 0.35 * k, LV[k] + 0.15 * Math.sin(x * 0.7 + k)));
const deg = Math.PI / 180;
export const T = {
  leaf: [-4.5, DY + 0.2, ZB + 1.6], tail: [-11.2, PY + 0.2, -1.2], cw: [-12.2, PY - 0.5, -1.0], pivot: [-PX, PY, -1.0],
  gear: [-PX, PY - 2.55, -0.6], chamber: [-10.4, -2.4, -1.2], river: [0, -1.5, 0.02], tower: [-11.9, 12, ZB + 2.2],
  walk: [0, 11.5, ZB + 1.2], steam: [-30.5, 9.2, -6], acc: [-35.3, 7.2, -2.6], ship: [5.5, 6, -14], bus: [-3, DY + 1.4, ZB + 0.5],
  gap: [0, DY + 0.6, ZB + 1.6],
};
export const CAMS = {
  hook: {pos: [-1, 8.5, 30], look: [-5.5, 7.5, ZB], fov: 40},
  hookB: {pos: [1, 9.5, 40], look: [-2.5, 8, ZB], fov: 40},
  wide: {pos: [0, 9.5, 58], look: [0, 7.5, ZB], fov: 40},
  pier: {pos: [-6.5, 2.2, 15], look: [-10.2, 0.6, -1.5], fov: 40},
  lever: {pos: [-4.5, 3.5, 27], look: [-6.5, 2.2, ZB], fov: 40},
  cw: {pos: [-9.6, 1.4, 8.5], look: [-11.4, 0.4, -1.5], fov: 40},
  gear: {pos: [-7.4, 0.6, 7.5], look: [-9.4, -0.6, -1.5], fov: 40},
  steam: {pos: [-23, 10.5, 25], look: [-32, 5, -4], fov: 40},
  open: {pos: [1, 8, 47], look: [1, 7.5, ZB], fov: 40},
  chamber: {pos: [-8, 0.5, 13], look: [-10.8, -0.6, -1.5], fov: 40},
  ship: {pos: [2.5, 7, 22], look: [5.5, 5.5, -14], fov: 40},
  bus: {pos: [3, 5.8, 10], look: [-5, 3.4, ZB], fov: 40},
  busB: {pos: [7, 5.4, 10], look: [2.2, 3.2, ZB], fov: 40},
  end: {pos: [0, 10, 52], look: [0, 7.5, ZB], fov: 40},
  cover: {pos: [4, 8, 24], look: [-3, 6.5, ZB], fov: 40},
};

export function build(scene, sky) {
  const K = makeKit(scene, {stoneT: '#d9ccb4', stoneD: '#b8a98f', slate: '#5f6b78', blueS: '#6f9cc8', blueD: '#4f78a6', iron: '#4a4d55',
    chamberW: '#8f8676', redBus: '#c8382e', sail: '#f3ead8', hull: '#3b2f2a', gearC: '#b88a3c', cutStone: '#a89a84', accC: '#7d8a96'});
  const {add, box, cyl, tree, fir, cloud} = K;
  if (scene.fog) { scene.fog.near = 70; scene.fog.far = 260; }
  const PIERS = [[-13.8, -7.6], [7.6, 13.8]];
  cutFace(K, LAYERS, bound, -60, 60, PIERS.map(([a, b]) => ({x0: a, x1: b, y0: -4.6, y1: 30})), 0, 0.25);
  // берега и дно сеткой
  { const xs = [], zs = []; for (let x = -60; x <= 60 + 1e-6; x += 0.5) xs.push(x); for (let z = 0; z >= -60 - 1e-6; z -= z > -10 ? 0.5 : 1.0) zs.push(z);
    const P = [], I = []; for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) P.push(xs[i], Math.min(S(xs[i], zs[j]), DY - 0.15), zs[j]);
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + 1, c = a + xs.length, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const ng = g.toNonIndexed(); ng.computeVertexNormals(); add(ng, 'grass', 0, 0, 0, {cast: false}); }
  hills(K, 'hillMid', -59.5, -110, (x, z) => DY + 5 * sm((-z - 60) / 30) * (0.55 + 0.45 * Math.sin(x * 0.07 + 0.8)) + vnoise(x * 0.12, 0, z * 0.12), 3);
  hills(K, 'hillFar', -106, -190, (x, z) => 4 + 14 * sm((-z - 106) / 60) * (0.55 + 0.45 * Math.sin(x * 0.04 + 2.5)) + 2 * vnoise(x * 0.06, 3, z * 0.06), 6);
  // набережные — каменные стенки
  for (const s of [-1, 1]) { box(1.2, DY + 4.3, 60, 'stoneD', s * 22.4, (DY - 4.3) / 2 - 0.05, -30.3, {r: 0.04}); }
  // Темза: гладь (вокруг опор — полосами), вода на срезе
  const waterM = K.M('water', {water: 1, opacity: 0.9, smooth: true});
  const wplane = (x0, x1, z0, z1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z0 - z1), waterM); m.geometry.rotateX(-Math.PI / 2); m.position.set((x0 + x1) / 2, WL, (z0 + z1) / 2); m.renderOrder = 5; scene.add(m); };
  wplane(-21.8, 21.8, -6.4, -62); wplane(-21.8, -13.8, -0.02, -6.4); wplane(-7.6, 7.6, -0.02, -6.4); wplane(13.8, 21.8, -0.02, -6.4);
  { const P = []; for (let x = -21.75; x < 21.75; x += 0.25) { if (PIERS.some(([a, b]) => x + 0.125 > a && x + 0.125 < b)) continue; const b1 = Math.min(S(x, 0), WL), b2 = Math.min(S(x + 0.25, 0), WL); if (b1 >= WL && b2 >= WL) continue; P.push(x, b1, 0, x + 0.25, b2, 0, x + 0.25, WL, 0, x, b1, 0, x + 0.25, WL, 0, x, WL, 0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: '#4f8fbf', transparent: true, opacity: 0.85, depthWrite: false})); m.renderOrder = 6; scene.add(m); }

  // опоры: камера открыта на срезе (z = 0)
  const PZ0 = -6.2, PZ1 = 0;
  for (const s of [-1, 1]) {
    const xo = s * 13.8, xi = s * 7.6, cx = (xo + xi) / 2, Y0 = -4.6;
    const X = (a) => s * a; // зеркало
    box(6.2, 1.6, 6.2, 'stoneD', cx, Y0 + 0.8, PZ0 + 3.1, {r: 0.03}); // дно камеры (верх −3.0)
    box(6.2, DY - Y0, 0.3, 'stoneT', cx, (DY + Y0) / 2, PZ0 + 0.15, {}); // задняя стенка
    box(0.8, DY - Y0, 6.2, 'stoneT', X(13.4), (DY + Y0) / 2, PZ0 + 3.1, {}); // наружная
    box(0.3, (PY - 0.45) - Y0, 6.2, 'stoneT', X(7.75), ((PY - 0.45) + Y0) / 2, PZ0 + 3.1, {}); // к реке, ниже щели
    // перекрытие под дорогой над хвостом
    box(3.1, 0.33, 6.2, 'stoneD', X(11.75), DY - 0.17, PZ0 + 3.1, {r: 0.02});
    // внутренняя отделка камеры (темнее), стоит на 3 см перед стенами
    box(5.0, DY - 0.4 + 3.0, 0.05, 'chamberW', X(10.6), (DY - 0.4 - 3.0) / 2, PZ0 + 0.33, {cast: false});
    // срез опоры: рамка из «распиленного» камня на передней грани
    box(0.8, DY - Y0, 0.06, 'cutStone', X(13.4), (DY + Y0) / 2, PZ1 + 0.03, {cast: false});
    box(0.3, (PY - 0.45) - Y0, 0.06, 'cutStone', X(7.75), ((PY - 0.45) + Y0) / 2, PZ1 + 0.03, {cast: false});
    box(6.2, 1.6, 0.06, 'cutStone', cx, Y0 + 0.8, PZ1 + 0.03, {cast: false});
    box(3.1, 0.33, 0.06, 'cutStone', X(11.75), DY - 0.17, PZ1 + 0.03, {cast: false});
    // лампы в камере
    for (const zz of [-5.6]) for (const xx of [9.4, 12.6]) add(new THREE.SphereGeometry(0.12, 8, 6), 'lamp', X(xx), DY - 0.75, zz, {mat: {emissive: 1, win: 1, ei: 1.2}, cast: false});
    // дорога над опорой (между башенными ногами)
    box(3.6, 0.04, 3.0, 'asphalt', X(12.0), DY + 0.02, ZB, {r: 0.005});
    // башня: две ноги, арка, верх, турели, шпили
    const tx = X(12.0), TW = 3.2, TD = 4.6, TB = DY + 0.12;
    for (const dz of [-1, 1]) box(TW, 2.3, 0.75, 'stoneT', tx, TB + 1.15, ZB + dz * 1.92, {r: 0.03});
    box(TW, 13.0, TD, 'stoneT', tx, TB + 2.3 + 6.5, ZB, {r: 0.04});
    box(TW + 0.3, 0.35, TD + 0.3, 'stoneD', tx, TB + 2.3 + 0.17, ZB, {r: 0.03});
    const top = TB + 15.3;
    box(TW + 0.3, 0.3, TD + 0.3, 'stoneD', tx, top + 0.15, ZB, {r: 0.03});
    add(new THREE.ConeGeometry(2.3, 3.2, 4), 'slate', tx, top + 1.9, ZB, {rot: [0, Math.PI / 4, 0]});
    for (const ax of [-1, 1]) for (const az of [-1, 1]) {
      const qx = tx + ax * TW / 2, qz = ZB + az * TD / 2;
      cyl(0.42, 0.42, top + 1.6 - TB, 'stoneT', qx, (top + 1.6 + TB) / 2, qz, {seg: 8});
      add(new THREE.ConeGeometry(0.55, 1.8, 8), 'slate', qx, top + 2.5, qz, {});
      cyl(0.04, 0.04, 0.7, 'gearC', qx, top + 3.7, qz, {seg: 5});
    }
    // окна башни (выступают на 0.16 м)
    for (let k = 0; k < 4; k++) for (const wx of [-0.75, 0.75]) box(0.42, 1.2, 0.16, 'glass', tx + wx, TB + 4.2 + k * 2.6, ZB + TD / 2 + 0.08, {mat: {emissive: 1, win: 1, ei: 0.5}, cast: false});
    // ось-цапфа крыла
    cyl(0.32, 0.32, 5.6, 'iron', X(PX), PY, ZB, {rot: [Math.PI / 2, 0, 0], seg: 12});
    // шестерня + мотор (закреплены в камере)
    box(1.0, 0.7, 0.9, 'accC', X(PX) + s * 1.0, PY - 2.55, ZB + 1.9, {r: 0.05});
  }
  // пинионы (крутятся)
  const gearShape = (r0, r1, n, a0 = 0, a1 = Math.PI * 2, inner = 0) => {
    const sh = new THREE.Shape(); const N = n * 2; const full = a1 - a0 > 6.2;
    for (let i = 0; i <= N; i++) { const a = a0 + (a1 - a0) * i / N, r = i % 2 ? r1 : r0; const p = [Math.cos(a) * r, Math.sin(a) * r]; i ? sh.lineTo(...p) : sh.moveTo(...p); }
    if (!full) { for (let i = N; i >= 0; i--) { const a = a0 + (a1 - a0) * i / N; sh.lineTo(Math.cos(a) * inner, Math.sin(a) * inner); } }
    sh.closePath(); return sh;
  };
  const pinions = [];
  for (const s of [-1, 1]) for (const dz of [1.3, -1.3]) {
    const g = new THREE.Group(); g.position.set(s * PX, PY - 2.55, ZB + dz - 0.12); scene.add(g);
    add(new THREE.ExtrudeGeometry(gearShape(0.3, 0.4, 10), {depth: 0.24, bevelEnabled: false}), 'gearC', 0, 0, 0, {parent: g});
    pinions.push({g, s});
  }
  // крылья
  const leaves = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * PX, PY, ZB); scene.add(piv);
    const L = new THREE.Group(); L.scale.x = -s; piv.add(L); // локально +x — к середине реки
    box(9.0, 0.3, 3.0, 'asphalt', 4.5, 0.85, 0, {parent: L, r: 0.02});
    for (const dz of [-1.35, 1.35]) { box(9.0, 1.1, 0.22, 'blueS', 4.5, 0.3, dz, {parent: L, r: 0.03}); box(8.1, 0.08, 0.06, 'blueD', 4.95, 1.55, dz + Math.sign(dz) * 0.1, {parent: L}); for (let x = 0.9; x < 9; x += 0.9) box(0.06, 0.55, 0.06, 'blueD', x, 1.27, dz + Math.sign(dz) * 0.1, {parent: L}); }
    for (let x = 0.8; x < 9; x += 1.6) box(0.12, 0.8, 2.5, 'blueD', x, 0.3, 0, {parent: L});
    for (let x = 0.6; x < 8.8; x += 2.2) box(1.0, 0.03, 0.12, 'white', x, 1.015, 0, {parent: L, cast: false});
    // хвост в опоре + противовес
    for (const dz of [-1.35, 1.35]) box(3.4, 0.7, 0.24, 'blueD', -1.7, 0.1, dz, {parent: L, r: 0.03});
    const cwM = K.M('iron');
    const cw = box(1.3, 1.2, 3.0, 'iron', -3.15, -0.1, 0, {parent: L, r: 0.05});
    // зубчатый сектор под осью (на хвосте)
    for (const dz of [1.3, -1.3]) add(new THREE.ExtrudeGeometry(gearShape(2.17, 2.32, 44, 182 * deg, 274 * deg, 1.85), {depth: 0.2, bevelEnabled: false}), 'gearC', 0, 0, dz - 0.1, {parent: L});
    for (const dz of [1.3, -1.3]) { const sp = box(0.12, 2.0, 0.12, 'gearC', -0.7, -0.95, dz, {parent: L}); sp.rotation.z = -0.35; }
    leaves.push({piv, s, cw});
  }
  const glowM = new THREE.MeshBasicMaterial({color: '#ffcf5a', transparent: true, opacity: 0, depthWrite: false});
  const glows = leaves.map(({cw}) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.4, 3.2), glowM); m.renderOrder = 8; cw.add(m); return m; });
  // верхние галереи между башнями (решётка)
  for (const dz of [-1.2, 1.2]) {
    const y0 = 12.4, y1 = 13.4, x0 = -10.4, x1 = 10.4, zz = ZB + dz;
    for (const y of [y0, y1]) box(x1 - x0, 0.18, 0.5, 'blueS', 0, y, zz, {r: 0.02});
    for (let x = x0; x < x1 - 0.1; x += 1.3) { const m = box(0.1, Math.hypot(1.3, 1.0), 0.12, 'blueD', x + 0.65, (y0 + y1) / 2, zz + 0.22, {}); m.rotation.z = Math.atan2(1.3, 1.0) * ((Math.round((x - x0) / 1.3) % 2) ? 1 : -1); box(0.1, 1.0, 0.12, 'blueS', x, (y0 + y1) / 2, zz + 0.22, {}); }
  }
  // боковые пролёты: дорога + цепи + подвески
  for (const s of [-1, 1]) {
    box(10.4, 0.3, 3.0, 'asphalt', s * 19.0, DY - 0.15, ZB, {r: 0.02});
    for (const dz of [-1.35, 1.35]) box(10.4, 0.9, 0.22, 'blueS', s * 19.0, DY - 0.6, ZB + dz, {r: 0.03});
    box(1.4, DY + 4.6, 3.6, 'stoneT', s * 19.2, (DY - 4.6) / 2 - 0.3, ZB, {r: 0.04});
    for (const dz of [-1.55, 1.55]) {
      const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(s * 13.8, 12.2, ZB + dz), new THREE.Vector3(s * 19, -0.5, ZB + dz), new THREE.Vector3(s * 24.2, 6.4, ZB + dz));
      add(new THREE.TubeGeometry(c, 40, 0.16, 6, false), 'blueS', 0, 0, 0, {});
      for (let x = 14.6; x < 24; x += 0.9) { const u = (x - 13.8) / 10.4; let lo = 0, hi = 1; for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2; (c.getPoint(m).x * s < x ? (lo = m) : (hi = m)); } const yc = c.getPoint(lo).y; if (yc - DY > 0.3) box(0.05, yc - DY, 0.05, 'blueD', s * x, (yc + DY) / 2, ZB + dz, {}); }
    }
    // береговые башенки-якоря
    box(1.6, 5.0, 4.0, 'stoneT', s * 24.8, DY + 2.5, ZB, {r: 0.04}); add(new THREE.ConeGeometry(1.3, 1.6, 4), 'slate', s * 24.8, DY + 5.8, ZB, {rot: [0, Math.PI / 4, 0]});
    box(24, 0.12, 3.0, 'asphalt', s * 37.6, DY + 0.06 - 0.15, ZB, {r: 0.01});
  }
  // фонари вдоль моста
  for (const x of [-20, -16, -12.8, 12.8, 16, 20]) for (const dz of [-1.75, 1.75]) { cyl(0.05, 0.06, 1.6, 'iron', x, DY + 0.8, ZB + dz, {seg: 6}); add(new THREE.SphereGeometry(0.13, 8, 6), 'lamp', x, DY + 1.68, ZB + dz, {mat: {emissive: 1, win: 1, ei: 1.3}, cast: false}); }
  // машинный зал (левый берег): кирпичный дом, труба, два аккумулятора, труба давления к опоре
  const EX = -30.5, EZ = -6;
  box(6.0, 3.6, 4.4, 'brick', EX, DY + 1.8, EZ, {r: 0.04});
  { const sh = new THREE.Shape(); sh.moveTo(-3.2, 0); sh.lineTo(3.2, 0); sh.lineTo(0, 1.6); sh.closePath(); add(new THREE.ExtrudeGeometry(sh, {depth: 4.8, bevelEnabled: false}), 'slate', EX, DY + 3.6, EZ - 2.4, {}); }
  for (let i = 0; i < 3; i++) box(0.9, 1.5, 0.16, 'glass', EX - 2 + i * 2, DY + 1.9, EZ + 2.28, {mat: {emissive: 1, win: 1, ei: 0.6}, cast: false});
  cyl(0.45, 0.6, 7.5, 'brick', EX + 1.6, DY + 3.75 + 2, EZ - 1.0, {seg: 10});
  const steam = K.smoke(EX + 1.6, DY + 9.6, EZ - 1.0, 7, 1.3);
  for (const dx of [0, 1.8]) { cyl(0.6, 0.6, 5.2, 'accC', -36.2 + dx, DY + 2.6, -2.6, {seg: 14}); cyl(0.75, 0.75, 0.5, 'iron', -36.2 + dx, DY + 5.45, -2.6, {seg: 14}); }
  K.pipe([[-34.4, DY + 0.4, -2.6], [-23, DY + 0.4, -2.6], [-22.2, DY - 0.6, -4.0], [-21.6, DY - 1.5, -4.6], [-13.9, DY - 1.5, -4.6]], 0.14, 'iron', {});
  // правый берег: дома-склады и деревья
  for (const [hx, hz] of [[30, -8], [36, -12], [29, -16]]) { const g = new THREE.Group(); g.position.y = DY - 0.15; scene.add(g); const H = {parent: g, wall: 'stoneT'}; house(K, hx, hz - 2, hz + 2, H); }
  { const r = rnd(7); for (let i = 0, n = 0; i < 300 && n < 34; i++) { const x = (r() < 0.5 ? -1 : 1) * lerp(25.5, 56, r()), z = lerp(-56, -9, r()); if (x < -24 && x > -39 && z > -12) continue; if (x > 26 && x < 40 && z > -19) continue; if (n % 3 === 0) fir(x, DY - 0.2, z, 0.8 + r() * 0.4, false); else tree(x, DY - 0.2, z, 0.9 + r() * 0.5, 0.6 + r() * 0.3, n + 400); n++; } }
  // корабль-барк: корпус, три мачты, паруса
  const ship = new THREE.Group(); scene.add(ship);
  { const sh = new THREE.Shape(); sh.moveTo(-2.4, 0.9); sh.lineTo(2.0, 0.9); sh.lineTo(2.6, 1.1); sh.lineTo(2.1, -0.4); sh.lineTo(-2.2, -0.4); sh.closePath();
    const hg = new THREE.ExtrudeGeometry(sh, {depth: 1.2, bevelEnabled: false}); hg.translate(0, 0, -0.6); hg.rotateY(-Math.PI / 2); add(hg, 'hull', 0, 0, 0, {parent: ship});
    box(1.05, 0.08, 4.2, 'wood', 0, 0.92, 0, {parent: ship});
    for (const [mz, h] of [[-1.4, 7.6], [0, 9.0], [1.3, 7.0]]) { cyl(0.07, 0.09, h, 'woodDark', 0, 0.9 + h / 2, mz, {parent: ship, seg: 6});
      for (let k = 0; k < 3; k++) { const w = 2.8 - k * 0.55, y = 2.2 + k * (h - 2.2) / 3.2; box(w, (h - 2.2) / 3.6, 0.06, 'sail', 0, y + 0.6, mz + 0.12, {parent: ship}); box(w + 0.2, 0.06, 0.06, 'woodDark', 0, y + 0.6 + (h - 2.2) / 7.2, mz + 0.06, {parent: ship}); } }
    box(0.03, 0.5, 0.5, 'red', 0, 10.1, 0, {parent: ship}); }
  // автобус-даблдекер
  const bus = new THREE.Group(); scene.add(bus);
  { box(2.1, 1.05, 0.66, 'redBus', 0, 0.68, 0, {parent: bus, r: 0.06});
    for (const y of [0.55, 0.98]) box(1.85, 0.22, 0.72, 'glassDark', 0.05, y, 0, {parent: bus, r: 0.02, cast: false});
    for (const x of [-0.65, 0.7]) cyl(0.17, 0.17, 0.7, 'tyre', x, 0.17, 0, {parent: bus, rot: [Math.PI / 2, 0, 0], seg: 10});
    add(new THREE.SphereGeometry(0.06, 6, 5), 'lamp', 1.06, 0.35, 0.22, {parent: bus, mat: {emissive: 1, win: 1, ei: 1.5}, cast: false}); add(new THREE.SphereGeometry(0.06, 6, 5), 'lamp', 1.06, 0.35, -0.22, {parent: bus, mat: {emissive: 1, win: 1, ei: 1.5}, cast: false}); }
  const cars = []; for (let i = 0; i < 4; i++) { const c = new THREE.Group(); scene.add(c); box(1.0, 0.4, 0.55, ['white', 'blue', 'yellowCar', 'carBody'][i], 0, 0.3, 0, {parent: c, r: 0.08}); box(0.55, 0.28, 0.5, 'glassDark', -0.05, 0.62, 0, {parent: c, r: 0.06}); cars.push(c); }
  const clouds = [cloud(sky, -24, 26, -70, 3.4, 51), cloud(sky, 14, 30, -80, 4.0, 52), cloud(sky, 34, 22, -60, 2.6, 53), cloud(sky, -6, 34, -90, 3.0, 54)];

  // высота дороги крыла (знак s, угол a) в точке x
  const deckY = (s, a, x) => { const d = (PX - s * x) / Math.cos(a); return PY + d * Math.sin(a) + 1.0 / Math.cos(a); };
  const animate = (q) => {
    const t = q.t, op = sm(q.open ?? 0) * 86;
    const aL = (q.aL ?? op) * deg, aR = (q.aR ?? op) * deg;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    leaves.forEach(({piv, s}) => { piv.rotation.z = -s * (s < 0 ? aL : aR); });
    pinions.forEach(({g, s}) => { g.rotation.z = -s * (s < 0 ? aL : aR) * (2.25 / 0.35) * -1 + 0.16; });
    glowM.opacity = 0.45 * sm(q.glow ?? 0);
    steam(t, q.steam ?? 0);
    // корабль идёт по реке к мосту
    const sp = q.ship ?? 0; ship.position.set(5.5, 0.05 + 0.04 * Math.sin(t * 1.3), lerp(-58, -8.5, sp)); ship.rotation.z = 0.015 * Math.sin(t * 0.9); ship.visible = sp > 0.001;
    // автобус: по левому крылу вверх, прыжок через щель, на правое крыло
    const bu = q.bus ?? -1; bus.visible = bu >= 0;
    if (bu >= 0) {
      const x = lerp(-17, 7, bu), xt = -PX + PX * Math.cos(aL) - 0.0, x1 = 2.4;
      let y, ang;
      if (x <= -PX) { y = DY; ang = 0; } else if (x <= xt) { y = deckY(-1, aL, x) - 0.0; ang = aL; }
      else if (x < x1) { const y0 = deckY(-1, aL, xt), k = Math.tan(aL), y1v = deckY(1, aR, x1), c = (y0 + k * (x1 - xt) - y1v) / ((x1 - xt) ** 2); const u = x - xt; y = y0 + k * u - c * u * u; ang = Math.atan(k - 2 * c * u); }
      else if (x < PX) { y = deckY(1, aR, x); ang = -aR; } else { y = DY; ang = 0; }
      bus.position.set(x, y + 0.02, ZB + 0.7); bus.rotation.z = ang;
    }
    const busy = (q.cars ?? 1) > 0.5 && op < 1 && (q.aL ?? 0) < 0.5;
    cars.forEach((c, i) => { const dir = i % 2 ? -1 : 1, u = ((t * 0.04 + i * 0.27) % 1 + 1) % 1; c.position.set(dir * lerp(-40, 40, u), DY + 0.0, ZB + dir * 0.7); c.rotation.y = dir > 0 ? 0 : Math.PI; c.visible = busy; });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
