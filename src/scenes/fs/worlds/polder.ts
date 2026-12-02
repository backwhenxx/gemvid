// @ts-nocheck
// Мир «Как Нидерланды живут ниже моря» (03.12): Киндердейк, мельницы-насосы. 1 ед. = 1 м. Срез по z=0, профиль вытянут вдоль −z
// (каналы и дамбы идут параллельно, ряды мельниц уходят вдаль). Слева польдер с канавами (ниже моря), дамба с мельницей 1
// (колесо с лопатками поднимает воду из польдера в средний канал-боезем), дамба с мельницей 2 (из боезема в реку), река с баржами.
// Красный пунктир — уровень моря. Мельница 1 в разрезе: вал крыльев → тормозное колесо → вертикальный вал → коронное колесо → вал колеса.
// q: t, cut (0..1 передняя половина башни уезжает вверх), sea (пунктир 0..1), rain, flood (вода в канавах), wind, sink (торф оседает 0..1),
//    peat (подсветка торфа), gear (подсветка шестерён). Скорость крыльев — от глобального t (с TF крутятся в 1,6 раза быстрее).
import * as THREE from 'three';
import {makeKit, house, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 0.5;
const X0 = -130, X1 = 140, ZB = -420, ZR = -1.9;
const R = 3.5, RR = R + 0.25;
const MILLS = [{x: 0, y0: 0, z: -9, cy: 0.4, out: -12}, {x: 16, y0: 2.4, z: -9, cy: 2.6, out: -20}];
const RACE = MILLS.map((m) => ({x0: m.x - 3.8, x1: m.x + 3.8, yb: m.cy - RR - 0.3}));
const BW = -0.6, RVW = 1.2, TF = 50.6, W = 0.75;
const DITCH = [-18, -34, -50, -66, -82, -98, -114];
const PF = (s) => -2 - 1.0 * s;
const PW = (f, s) => -2.5 + 0.45 * f - 0.75 * s;
export function surf(x, s = 0) {
  const pf = PF(s);
  if (x < -4.4) {
    let y = pf;
    for (const d of DITCH) { const u = Math.abs(x - d); if (u < 1.1) y = Math.min(y, pf - 1.3 * Math.min(1, (1.1 - u) / 0.6)); }
    const u = Math.abs(x + 7); if (u < 2.6) y = Math.min(y, lerp(pf, -3.8, Math.min(1, (2.6 - u) / 1.0)));
    return y;
  }
  if (x < -3.0) return lerp(pf, 0, (x + 4.4) / 1.4);
  if (x <= 3.0) return 0;
  if (x < 5.6) return lerp(0, -2.8, (x - 3) / 2.6);
  if (x < 10.4) return -2.8;
  if (x < 13.0) return lerp(-2.8, 2.4, (x - 10.4) / 2.6);
  if (x <= 19.0) return 2.4;
  if (x < 24) return lerp(2.4, -5, (x - 19) / 5);
  if (x < 104) return -5;
  if (x < 110) return lerp(-5, 1.9, (x - 104) / 6);
  return 1.9;
}
const COL = {grass: '#8fbf5a', grass2: '#a6c866', dike: '#9fc06a', dikeCut: '#a08a6c', peat: '#5a4032', clay: '#8d918a', sand: '#e2c896',
  brickM: '#7a4a3c', brick: '#9a5a48', brickIn: '#e0c2a4', cutC: '#8a6a5a', thatch: '#5e5348', stock: '#ece4d2', lattice: '#6e4a33', cloth: '#f1e6cc', redS: '#c8453a',
  wheel: '#8a5a3a', sea: '#d8453a', hull: '#2f4a6a', cabin: '#f0e8d8', gearC: '#c9a24a', church: '#d9cbb4', spire: '#4a5260'};

export const T = {
  mill: [0, 9, -5.6], sails: [-7, 18, -4.4], wheel: [1.6, -1.2, -0.3], wheel2: [17.6, 1.2, -0.3], river: [40, RVW, 0], field: [-26, -2, 0],
  sea: [-12, 0, 0], ditch: [-18, -2.5, 0], boezem: [7.5, BW, 0], shaft: [0, 6.5, -9], gears: [0, 13.4, -8.2], axle: [0, 0.4, -3.6],
  peat: [-28, -4.6, 0], low: [-40, -3.2, 0], mill2: [16, 11, -5.6], tail: [0, 6, -17],
};
export const CAMS = {
  hook: {pos: [10, 4.5, 19], look: [0, 4.5, -4], fov: 40},
  hookB: {pos: [7, 7, 30], look: [0, 7, -6], fov: 40},
  wide: {pos: [34, 20, 52], look: [4, 5, -45], fov: 40},
  cutA: {pos: [24, 5, 34], look: [20, 1.5, 0], fov: 40},
  cutB: {pos: [-13, 4, 28], look: [-11, 0, 0], fov: 40},
  rain: {pos: [-8, 8, 34], look: [-8, 1.5, -6], fov: 40},
  tower: {pos: [8, 10, 26], look: [0, 7.5, -8], fov: 40},
  wheel: {pos: [6, 2.5, 15], look: [0.5, -0.5, -1.5], fov: 40},
  ladder: {pos: [-16, 9, 34], look: [12, 2, -4], fov: 40},
  peat: {pos: [-22, 2, 24], look: [-20, -2, 0], fov: 40},
  sink: {pos: [-30, 6, 30], look: [-26, 0, -6], fov: 40},
  low: {pos: [-44, 3, 20], look: [-38, -0.5, -10], fov: 40},
  end: {pos: [-46, 4, 30], look: [2, 6, -20], fov: 40},
  cover: {pos: [12, 4, 26], look: [2, 6, -6], fov: 40},
};

// угол крыльев: ровно W рад/с, после TF плавно до 1,6·W (интеграл smoothstep за 2 с)
const sailA = (t) => { if (t <= TF) return W * t; const u = Math.min(1, (t - TF) / 2); return W * t + 0.6 * W * (2 * (u * u * u - u * u * u * u / 2) + Math.max(0, t - TF - 2)); };

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 60; scene.fog.far = 330; }
  const K = makeKit(scene, COL);
  const {add, box, cyl, blob, cloud, tree} = K;
  const polG = new THREE.Group(); scene.add(polG); // всё, что стоит на польдере, — оседает вместе с ним

  // ── земля: профиль, вытянутый вдоль −z; полосы полей между канавами — разного цвета; у среза вырезы под колёса
  const XS = []; for (let x = X0; x <= X1 + 1e-6; x += 0.25) XS.push(+x.toFixed(3));
  for (const r of RACE) for (const v of [r.x0, r.x1]) if (!XS.includes(v)) XS.push(v);
  for (const d of DITCH) for (const v of [d - 1.1, d - 0.5, d + 0.5, d + 1.1]) if (!XS.includes(v)) XS.push(v);
  XS.sort((a, b) => a - b);
  const inRace = (xa, xb) => RACE.some((r) => xa >= r.x0 - 1e-6 && xb <= r.x1 + 1e-6);
  const grounds = [];
  const mkStrip = (xa, xb, role) => {
    const xs = XS.filter((x) => x >= xa - 1e-6 && x <= xb + 1e-6), P = [], I = [], rows = [[0, ZR], [ZR, ZB]];
    let n = 0;
    for (const [za, zb] of rows) for (let i = 0; i < xs.length - 1; i++) {
      if (za === 0 && inRace(xs[i], xs[i + 1])) continue;
      for (const [x, z] of [[xs[i], za], [xs[i + 1], za], [xs[i], zb], [xs[i + 1], zb]]) P.push(x, 0, z);
      I.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); n += 4;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    const m = add(g, role, 0, 0, 0, {cast: false}); grounds.push(m); return m;
  };
  { const cuts = [X0, ...DITCH.slice().reverse(), -4.4, 3.0, 10.4, 19.0, 104, X1]; const roles = ['grass2', 'grass', 'grass2', 'grass', 'grass2', 'grass', 'grass2', 'grass', 'dike', 'soil', 'dike', 'soil', 'grass'];
    for (let i = 0; i < cuts.length - 1; i++) mkStrip(cuts[i], cuts[i + 1], roles[i] ?? 'grass'); }
  const setGround = (s) => grounds.forEach((m) => { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, surf(p.getX(i), s)); p.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere(); });

  // ── срез: слои (насыпь дамбы, торф, глина, песок), дыры под колёсами
  const LAY = ['dikeCut', 'peat', 'clay', 'sand'];
  const bound = (k, x, s) => k === 0 ? surf(x, s) : k === 1 ? Math.min(surf(x, s), -1.6) : k === 2 ? Math.min(surf(x, s), -6 + 0.25 * Math.sin(x * 0.21)) : k === 3 ? -11 + 0.5 * Math.sin(x * 0.11 + 1) : -26;
  const cutMeshes = LAY.map((role) => { const g = new THREE.BufferGeometry(); return add(g, role, 0, 0, 0, {cast: false, mat: {smooth: true}}); });
  const buildCut = (s) => LAY.forEach((role, k) => {
    const P = [];
    for (let i = 0; i < XS.length - 1; i++) {
      const ua = XS[i], ub = XS[i + 1], um = (ua + ub) / 2;
      let sp = [[bound(k + 1, ua, s), bound(k, ua, s), bound(k + 1, ub, s), bound(k, ub, s)]];
      for (const h of RACE) { if (um < h.x0 || um > h.x1) continue; sp = sp.map((q) => [q[0], Math.min(q[1], h.yb), q[2], Math.min(q[3], h.yb)]).filter((q) => q[1] - q[0] > 1e-4 || q[3] - q[2] > 1e-4).map((q) => [q[0], Math.max(q[0], q[1]), q[2], Math.max(q[2], q[3])]); }
      for (const q of sp) for (const [u, y] of [[ua, q[0]], [ub, q[2]], [ub, q[3]], [ua, q[0]], [ub, q[3]], [ua, q[1]]]) P.push(u, y, 0);
    }
    const g = cutMeshes[k].geometry; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    const N = new Float32Array(P.length); for (let i = 2; i < N.length; i += 3) N[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.computeBoundingSphere();
  });
  const peatMat = cutMeshes[1].material, peatC0 = peatMat.color.clone(), peatC1 = new THREE.Color('#9a6440');

  // ── вода: фронт в срезе (столбцы от дна до уровня) + гладь вдоль −z
  const waterM = new THREE.MeshStandardMaterial({color: '#4fa8e0', flatShading: true, roughness: 0.35, transparent: true, opacity: 0.88, depthWrite: false});
  const waterF = new THREE.MeshStandardMaterial({color: '#3f8fd0', flatShading: true, roughness: 1});
  const waters = [];
  const mkWater = (xa, xb, bed, zEnd = ZB) => {
    const xs = XS.filter((x) => x >= xa - 1e-6 && x <= xb + 1e-6), n = xs.length - 1;
    const gF = new THREE.BufferGeometry(), gT = new THREE.BufferGeometry();
    gF.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 18), 3)); gT.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 18), 3));
    const mF = new THREE.Mesh(gF, waterF), mT = new THREE.Mesh(gT, waterM); mF.position.z = 0.02; mT.renderOrder = 3; mF.receiveShadow = mT.receiveShadow = true; scene.add(mF, mT);
    const w = {set: (lev, s = 0) => {
      const F = gF.attributes.position, Tp = gT.attributes.position; let j = 0;
      for (let i = 0; i < n; i++) { const a = xs[i], b = xs[i + 1], ya = bed ? bed(a) : surf(a, s), yb = bed ? bed(b) : surf(b, s), wet = lev > Math.min(ya, yb) + 1e-3;
        const ta = wet ? Math.min(ya, lev) : lev, tb = wet ? Math.min(yb, lev) : lev, xa2 = wet ? a : (a + b) / 2, xb2 = wet ? b : (a + b) / 2;
        const f = [[xa2, ta], [xb2, tb], [xb2, lev], [xa2, ta], [xb2, lev], [xa2, lev]]; for (const [x, y] of f) F.setXYZ(j, x, y, 0), j++;
        j -= 6; const top = [[xa2, 0], [xb2, 0], [xb2, zEnd], [xa2, 0], [xb2, zEnd], [xa2, zEnd]]; for (const [x, z] of top) Tp.setXYZ(j, x, lev + 0.005, z), j++; }
      F.needsUpdate = Tp.needsUpdate = true; gF.computeVertexNormals(); gT.computeVertexNormals(); gF.computeBoundingSphere(); gT.computeBoundingSphere(); }};
    waters.push(w); return w;
  };
  const wPol = mkWater(X0, -3.0), wBoe = mkWater(3.8, 12.2), wRiv = mkWater(19.0, 110);
  wBoe.set(BW); wRiv.set(RVW);

  // ── красный пунктир «уровень моря» (в срезе, чуть перед ним)
  const seaM = new THREE.MeshBasicMaterial({color: COL.sea});
  const dashes = []; for (let x = X0 + 1; x < X1 - 1; x += 2.2) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.16, 0.06), seaM); m.position.set(x, 0, 0.12); m.renderOrder = 7; scene.add(m); dashes.push(m); }

  // ── колёса: кирпичный жёлоб, стенки, задняя стена, навес из досок, колесо с лопатками, вода в отсеках
  const wheels = [], packets = [];
  const pakM = new THREE.MeshStandardMaterial({color: '#5ab4f0', flatShading: true, roughness: 0.4});
  MILLS.forEach((m, mi) => {
    const r = RACE[mi], oa = m.out * Math.PI / 180, yfl = m.cy - RR, yout = m.cy + RR * Math.sin(oa);
    const sh = new THREE.Shape(); sh.moveTo(r.x0, r.yb); sh.lineTo(r.x0, yfl); sh.lineTo(m.x, yfl);
    for (let i = 1; i <= 24; i++) { const a = -Math.PI / 2 + (oa + Math.PI / 2) * i / 24; sh.lineTo(m.x + RR * Math.cos(a), m.cy + RR * Math.sin(a)); }
    sh.lineTo(r.x1, yout); sh.lineTo(r.x1, r.yb); sh.closePath();
    add(new THREE.ExtrudeGeometry(sh, {depth: -ZR, bevelEnabled: false}), 'brick', 0, 0, ZR, {cast: false});
    const top = (x) => surf(x, 0);
    box(0.35, top(r.x0 + 0.2) + 0.25 - (m.cy - 1.2), -ZR, 'brick', r.x0 + 0.175, (top(r.x0 + 0.2) + 0.25 + m.cy - 1.2) / 2, ZR / 2, {r: 0.02});
    box(0.35, top(r.x1 - 0.2) + 0.25 - (yout + 0.9), -ZR, 'brick', r.x1 - 0.175, (top(r.x1 - 0.2) + 0.25 + yout + 0.9) / 2, ZR / 2, {r: 0.02});
    const wt = m.cy + 1.2;
    box(r.x1 - r.x0, wt - r.yb, 0.3, 'brickM', m.x, (wt + r.yb) / 2, ZR - 0.15, {r: 0.03});
    for (let i = 0; i < 14; i++) { const a = (8 + 164 * (i + 0.5) / 14) * Math.PI / 180, rr = R + 0.55, L = 2 * rr * Math.sin(164 / 14 / 2 * Math.PI / 180) + 0.08;
      box(L, 0.12, 1.6, 'woodDark', m.x + rr * Math.cos(a), m.cy + rr * Math.sin(a), ZR / 2 - 0.15, {rot: [0, 0, a + Math.PI / 2], r: 0.02}); }
    const g = new THREE.Group(); g.position.set(m.x, m.cy, -0.95); scene.add(g); wheels.push(g);
    cyl(0.38, 0.38, 1.7, 'woodDark', 0, 0, 0, {parent: g, rot: [Math.PI / 2, 0, 0], seg: 10});
    for (const z of [-0.62, 0.62]) add(new THREE.TorusGeometry(R - 0.08, 0.08, 6, 40), 'wheel', 0, 0, z, {parent: g});
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; for (const z of [-0.62, 0.62]) box(R - 0.2, 0.14, 0.12, 'wheel', (R / 2) * Math.cos(a), (R / 2) * Math.sin(a), z, {parent: g, rot: [0, 0, a], r: 0.02}); }
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; box(1.25, 0.09, 1.5, 'wheel', (R - 0.55) * Math.cos(a), (R - 0.55) * Math.sin(a), 0, {parent: g, rot: [0, 0, a], r: 0.015}); }
    const pk = []; for (let i = 0; i < 24; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 1.3), pakM); p.castShadow = false; scene.add(p); pk.push(p); }
    packets.push(pk);
    // бассейн у колеса (вход) и выход
    const inW = mkWater(r.x0 + 0.35, m.x, () => yfl, ZR); const outW = mkWater(m.x + RR * Math.cos(oa) + 0.05, r.x1, () => yout, ZR);
    m.inW = inW; m.outW = outW; m.yout = yout;
    // поток на выходе: струя падает в канал
    m.fall = box(0.5, Math.max(0.3, yout - (mi ? RVW : BW)) + 0.2, 1.3, 'water', r.x1 + 0.3, ((mi ? RVW : BW) + yout) / 2, -0.95, {r: 0.1, mat: {water: true, opacity: 0.75}, cast: false});
    m.fall.renderOrder = 4;
  });

  // ── мельницы
  const sailsAll = [], inner = {};
  const gearMat = K.M('gearC');
  const mill = (x, y0, z, o = {}) => {
    const H = 13, rB = 4.2, rT = 3.0, rAt = (y) => lerp(rB, rT, y / H), HY = y0 + 14.2;
    const front = new THREE.Group(); scene.add(front);
    const halfT = (ts, parent, role = 'brickM', side) => cyl(rT, rB, H + 0.6, role, x, y0 + (H - 0.6) / 2, z, {seg: 20, ts, tl: Math.PI, open: true, parent, mat: side ? {smooth: true, side} : {smooth: true}});
    if (o.cut) { halfT(Math.PI / 2, scene); cyl(rT - 0.25, rB - 0.25, H + 0.6, 'brickIn', x, y0 + (H - 0.6) / 2, z, {seg: 20, ts: Math.PI / 2, tl: Math.PI, open: true, cast: false, mat: {smooth: true, side: THREE.BackSide}}); halfT(-Math.PI / 2, front);
      for (const s of [-1, 1]) { const P = []; for (let i = 0; i < 16; i++) { const a = -0.6 + (H + 0.6) * i / 16, b = -0.6 + (H + 0.6) * (i + 1) / 16, ra = rAt(a), rb = rAt(b);
          const q = [[s * (ra - 0.25), a], [s * ra, a], [s * rb, b], [s * (rb - 0.25), b]], od = s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]; for (const k of od) P.push(x + q[k][0], y0 + q[k][1], z + 0.01); }
        const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); gg.computeVertexNormals(); add(gg, 'cutC', 0, 0, 0, {cast: false}); }
    } else cyl(rT, rB, H + 0.6, 'brickM', x, y0 + (H - 0.6) / 2, z, {seg: 20, mat: {smooth: true}});
    const P = o.cut ? front : scene;
    box(1.2, 2.2, 0.4, 'door', x, y0 + 1.1, z + rB - 0.05, {parent: P}); box(1.4, 0.18, 0.5, 'stone', x, y0 + 2.3, z + rB, {parent: P});
    for (const [yy, ax] of [[5, 0.5], [9, -0.4]]) { const rr = rAt(yy); box(0.7, 1.0, 0.3, 'glassDark', x + ax * rr, y0 + yy, z + rr * Math.cos(Math.asin(ax)) - 0.02, {parent: P, rot: [0, Math.asin(ax), 0]}); }
    // колпак: купол-капюшон (две половины), конёк
    const capY = y0 + H, dome = (ps, parent) => { const d = add(new THREE.SphereGeometry(3.3, 16, 8, ps, Math.PI, 0, Math.PI / 2), 'thatch', x, capY, z, {parent, mat: {side: THREE.DoubleSide}}); d.scale.set(1, 0.95, 1.3); return d; };
    if (o.cut) { dome(Math.PI, scene); dome(0, front); } else dome(0, scene), dome(Math.PI, scene);
    box(0.5, 0.4, 8.2, 'thatch', x, capY + 3.1, z, {r: 0.1, parent: o.cut ? front : scene});
    // вал крыльев и крылья
    cyl(0.32, 0.32, 6.4, 'woodDark', x, HY, z + 1.6, {rot: [Math.PI / 2, 0, 0], seg: 10});
    const sails = new THREE.Group(); sails.position.set(x, HY, z + 4.7); scene.add(sails); sailsAll.push({g: sails, ph: o.ph ?? 0});
    cyl(0.55, 0.55, 0.8, 'woodDark', 0, 0, 0, {parent: sails, rot: [Math.PI / 2, 0, 0], seg: 10});
    for (let i = 0; i < 4; i++) { const arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 2; sails.add(arm);
      box(0.42, 13, 0.4, 'stock', 0, 6.5, 0.25, {parent: arm, r: 0.05}); box(0.44, 1.2, 0.42, 'redS', 0, 12.5, 0.25, {parent: arm, r: 0.05});
      for (const ox of [0.35, 2.45]) box(0.16, 10.5, 0.16, 'lattice', -ox, 7.85, 0.1, {parent: arm, r: 0.03});
      for (let k = 0; k < 12; k++) box(2.3, 0.14, 0.14, 'lattice', -1.4, 2.8 + k * 0.92, 0.1, {parent: arm, r: 0.03});
      box(2.0, 10.0, 0.05, 'cloth', -1.4, 7.9, -0.1, {parent: arm, r: 0.02, mat: {side: THREE.DoubleSide}}); }
    // хвост (балка от колпака к земле) и ворот для поворота колпака
    { const a = new THREE.Vector3(x, capY + 0.6, z - 3.6), b = new THREE.Vector3(x, y0 + 1.0, z - 12.5), L = a.distanceTo(b);
      const t = add(new THREE.BoxGeometry(0.4, L, 0.4), 'woodDark', (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      for (const s of [-1, 1]) { const c = new THREE.Vector3(x + s * 2.2, capY - 0.6, z - 2.2), e = a.clone().lerp(b, 0.45), L2 = c.distanceTo(e);
        const st = add(new THREE.BoxGeometry(0.22, L2, 0.22), 'woodDark', (c.x + e.x) / 2, (c.y + e.y) / 2, (c.z + e.z) / 2); st.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), e.clone().sub(c).normalize()); }
      add(new THREE.TorusGeometry(0.9, 0.08, 6, 16), 'woodDark', x, y0 + 1.2, z - 12.1); for (let i = 0; i < 4; i++) box(1.8, 0.1, 0.1, 'woodDark', x, y0 + 1.2, z - 12.1, {rot: [0, 0, i * Math.PI / 4], r: 0.02}); }
    if (o.cut) {
      const kg = new THREE.Group(); kg.position.set(x, 0, z); scene.add(kg);
      cyl(0.3, 0.3, H + 0.4, 'wood', 0, y0 + H / 2, 0, {parent: kg, seg: 8});
      const gear = (r, n, w, parent, horiz) => { const g = new THREE.Group(); parent.add(g); cyl(r, r, w, 'gearC', 0, 0, 0, {parent: g, seg: 20, rot: horiz ? [0, 0, 0] : [Math.PI / 2, 0, 0]});
        for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; if (horiz) box(0.14, w + 0.16, 0.14, 'gearC', (r + 0.06) * Math.cos(a), 0.08 * 0, (r + 0.06) * Math.sin(a), {parent: g, r: 0.02}); else box(0.14, 0.14, w + 0.16, 'gearC', (r + 0.06) * Math.cos(a), (r + 0.06) * Math.sin(a), 0, {parent: g, r: 0.02}); } return g; };
      const wall = gear(0.9, 14, 0.3, kg, true); wall.position.y = y0 + 12.45;
      const crown = gear(1.0, 16, 0.3, kg, true); crown.position.y = y0 + 1.25;
      const brake = gear(1.6, 24, 0.3, scene, false); brake.position.set(x, HY, z + 1.05);
      const pin = gear(0.7, 12, 0.3, scene, false); pin.position.set(x, m0.cy, z + 1.15);
      cyl(0.24, 0.24, -0.95 - (z + 1.15) + 0.6, 'wood', x, m0.cy, (z + 1.15 - 0.95) / 2, {rot: [Math.PI / 2, 0, 0], seg: 8});
      for (const yy of [4.5, 9]) cyl(rAt(yy) - 0.27, rAt(yy) - 0.27, 0.2, 'wood', x, y0 + yy, z, {seg: 20, ts: Math.PI / 2, tl: Math.PI, cast: false});
      inner.kg = kg; inner.brake = brake; inner.pin = pin; inner.front = front;
      inner.fm = []; front.traverse((o2) => { if (o2.isMesh) { o2.material = o2.material.clone(); o2.material.transparent = true; inner.fm.push(o2.material); } });
    }
    return front;
  };
  const m0 = MILLS[0];
  mill(m0.x, m0.y0, m0.z, {cut: true});
  mill(MILLS[1].x, MILLS[1].y0, MILLS[1].z, {ph: 0.4});
  for (const [x, z, ph] of [[0, -42, 0.9], [0, -75, 0.2], [0, -108, 1.3], [0, -141, 0.6], [16, -44, 1.1], [16, -79, 0.3], [16, -114, 1.5]]) mill(x, x ? 2.4 : 0, z, {ph});

  // ── польдер: хутора, ивы, изгороди (группа polG оседает вместе с землёй)
  const hp = [[-26, -16, 0.9, 0.0], [-42, -34, 0.85, 0.3], [-58, -12, 0.8, -0.2]];
  for (const [x, z, s, ry] of hp) { const g = new THREE.Group(); g.position.set(x, PF(0) + 0.02, z); g.scale.setScalar(s); g.rotation.y = ry; polG.add(g); house(K, 0, -2.2, 2.2, {parent: g}); }
  { const r = rnd(7); let n = 0; for (let i = 0; i < 900 && n < 70; i++) { const x = lerp(-126, -11, r()), z = lerp(-4, -170, r());
      if (DITCH.some((d) => Math.abs(x - d) < 2.0) || Math.abs(x + 7) < 4) continue; if (hp.some(([hx, hz]) => Math.hypot(hx - x, hz - z) < 7)) continue;
      const t = tree(x, PF(0) - 0.05, z, 2.2 + r() * 1.2, 1.0 + r() * 0.5, 40 + n, {leafA: 'leaf2', leafB: 'leaf'}); scene.remove(t.g); polG.add(t.g); n++; } }
  // ряд ив вдоль канавы у самого среза и изгородь
  for (let z = -6; z > -60; z -= 7.5) { const t = tree(-21.5, PF(0) - 0.05, z, 2.6, 1.2, 300 + z, {leafA: 'leaf2', leafB: 'leaf'}); scene.remove(t.g); polG.add(t.g); }
  for (let z = -3; z > -40; z -= 2.2) box(0.14, 1.1, 0.14, 'wood', -28, PF(0) + 0.5, z, {parent: polG, r: 0.03});
  for (const y of [0.45, 0.9]) box(0.08, 0.1, 37, 'wood', -28, PF(0) + y, -21.5, {parent: polG, r: 0.02});
  // дорожка по дамбе 1 и скамья
  box(3.0, 0.08, -ZB - 20, 'gravel', -1.2, 0.05, (ZB - 20) / 2 - 12, {cast: false, r: 0.02});
  // ── дальний берег: деревня, церковь, деревья
  for (const [x, z, s, ry] of [[118, -30, 0.9, 0.2], [126, -48, 1.0, -0.1], [116, -70, 0.85, 0.4], [130, -90, 0.9, 0]]) { const g = new THREE.Group(); g.position.set(x, 1.92, z); g.scale.setScalar(s); g.rotation.y = ry + Math.PI / 2; scene.add(g); house(K, 0, -2.2, 2.2, {parent: g}); }
  box(5, 14, 5, 'church', 124, 1.9 + 7, -62, {r: 0.1}); add(new THREE.ConeGeometry(3.4, 11, 8), 'spire', 124, 1.9 + 19.5, -62);
  { const r = rnd(17); for (let i = 0; i < 40; i++) { const x = lerp(112, 138, r()), z = lerp(-10, -200, r()); if (Math.hypot(x - 124, z + 62) < 6) continue; tree(x, 1.85, z, 2.4, 1.2 + r() * 0.5, 500 + i); } }
  // ── баржи на реке
  const boats = [];
  for (const [x, col] of [[58, 'hull'], [82, 'barrel']]) { const g = new THREE.Group(); scene.add(g); boats.push(g);
    box(5.5, 1.6, 26, col, 0, RVW + 0.35, 0, {parent: g, r: 0.3}); box(5.0, 0.3, 18, 'woodDark', 0, RVW + 1.25, 3, {parent: g, r: 0.05});
    box(4.2, 2.4, 4, 'cabin', 0, RVW + 2.3, -10, {parent: g, r: 0.1}); box(4.4, 0.3, 4.4, 'roof', 0, RVW + 3.6, -10, {parent: g, r: 0.05});
    box(3.6, 0.8, 0.1, 'glassDark', 0, RVW + 2.8, -7.95, {parent: g, r: 0.02}); }
  // ── облака, дождь, ветер (прозрачное — в sky)
  const clouds = [cloud(sky, -40, 46, -150, 6, 61), cloud(sky, 30, 52, -190, 7, 62), cloud(sky, 80, 44, -140, 5, 63), cloud(sky, -90, 40, -120, 5, 64), cloud(sky, 0, 58, -240, 8, 65)];
  const rainM = new THREE.MeshBasicMaterial({color: '#dfe9f5', transparent: true, opacity: 0.0, depthWrite: false});
  const rain = []; { const r = rnd(33); for (let i = 0; i < 260; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.0, 0.09), rainM); m.userData = {x: lerp(-30, 12, r()), z: lerp(-2, -40, r()), o: r(), sp: lerp(0.8, 1.2, r())}; m.renderOrder = 9; m.frustumCulled = false; sky.add(m); rain.push(m); } }
  const windM = new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.7, depthWrite: false});
  const wind = []; { const r = rnd(77); for (let i = 0; i < 22; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 4.5), windM); m.userData = {x: lerp(-14, 14, r()), y: lerp(4, 26, r()), o: r(), sp: lerp(0.8, 1.2, r())}; m.renderOrder = 9; m.frustumCulled = false; sky.add(m); wind.push(m); } }
  const CP = Object.values(CAMS).map((c) => c.pos);
  { const L = CP.slice(); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) for (const f of [0.25, 0.5, 0.75]) CP.push(L[i].map((v, k) => lerp(v, L[j][k], f))); }

  let lastS = -1;
  const animate = (q) => {
    const t = q.t ?? 0, s = Math.round((q.sink ?? 0) * 1000) / 1000, fl = q.flood ?? 0, cut = q.cut ?? 0;
    if (s !== lastS) { setGround(s); buildCut(s); polG.position.y = PF(s) - PF(0); lastS = s; }
    const pw = PW(fl, s); wPol.set(pw, s);
    const a = sailA(t);
    sailsAll.forEach((o) => { o.g.rotation.z = a + o.ph; });
    const wa = a * 0.42;
    wheels.forEach((g, i) => { g.rotation.z = wa + i * 0.13; });
    // вода в отсеках на подъёме (сектор от низа до выхода); вход — уровень канала снизу
    MILLS.forEach((m, mi) => { const lowL = mi ? BW : pw, oa = m.out * Math.PI / 180;
      m.inW.set(lowL); m.outW.set(m.yout + 0.25);
      packets[mi].forEach((p, j) => { let ang = wa + mi * 0.13 + (j + 0.5) / 24 * Math.PI * 2; ang = ((ang + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
        const y = m.cy + (R - 0.42) * Math.sin(ang); const on = ang > -Math.PI / 2 - 0.15 && ang < oa && y > lowL - 0.6;
        p.visible = on; if (on) { const k = sm((ang + Math.PI / 2 + 0.15) / 0.3) * sm((oa - ang) / 0.25); p.position.set(m.x + (R - 0.42) * Math.cos(ang), y, -0.95); p.rotation.z = ang; p.scale.set(Math.max(0.05, k), 1, 1); } }); });
    // разрез мельницы 1: передняя половина башни и колпака уходит вверх
    const k = sm(cut); inner.front.visible = cut < 0.98; inner.fm.forEach((m) => { m.opacity = 1 - k; m.depthWrite = k < 0.5; });
    inner.kg.rotation.y = a * 1.3; inner.brake.rotation.z = a; inner.pin.rotation.z = wa;
    gearMat.emissive && gearMat.emissive.setRGB(0.3 * (q.gear ?? 0), 0.2 * (q.gear ?? 0), 0);
    peatMat.color.copy(peatC0).lerp(peatC1, sm(q.peat ?? 0));
    const sea = q.sea ?? 1; dashes.forEach((m, i) => { const u = sea * (dashes.length + 6) - i; m.visible = u > 0.02; m.scale.set(Math.max(0.02, Math.min(1, u)), 1, 1); });
    boats[0].position.set(58, 0, -40 - t * 2.2); boats[1].position.set(84, 0, -300 + t * 1.8);
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.4 + 0.08 * i); });
    const rn = q.rain ?? 0; rainM.opacity = 0.85 * sm(rn * 1.5);
    rain.forEach((m) => { const d = m.userData, u = ((d.o + t * 0.9 * d.sp) % 1 + 1) % 1; m.visible = rn > 0.02; m.position.set(d.x + u * 1.5, lerp(28, -3, u), d.z); m.rotation.z = 0.05; });
    const wd = q.wind ?? 0;
    wind.forEach((m, i) => { const d = m.userData, u = ((d.o + t * 0.25 * d.sp) % 1 + 1) % 1, Z = lerp(22, -14, u), X = d.x;
      let near = 1e9; for (const c of CP) near = Math.min(near, Math.hypot(c[0] - X, c[1] - d.y, c[2] - Z)); const nf = sm((near - 5) / 5);
      const vis = sm(wd * 1.5) * nf; m.visible = vis > 0.02; m.position.set(X, d.y, Z); m.scale.set(1, 1, Math.max(0.01, vis * sm(u / 0.12) * (1 - sm((u - 0.85) / 0.15)))); });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
