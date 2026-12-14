// @ts-nocheck
// Мир «Топ-5 рекордов дождя» (15.12, «Разберём!»): мокрая улица под ливнем, 1 ед. = 1 м.
// Вдоль улицы (x растёт) — пять мерок, слева направо: №5 стакан на скамейке (31 мм за минуту), №4 ведро (305 мм за 42 мин),
// №3 стеклянный бак у двери домика (1825 мм за сутки), №2 бак-«аквариум» во всю стену трёхэтажки (9,3 м за месяц),
// №1 бак во всю стену девятиэтажки (26,47 м за год). У баков — жёлтая линейка с метками и плавающий оранжевый мяч.
// Сзади — горы: ветер с океана (стрелка) поднимается по склону, туча цепляется за гребень, занавес дождя на склоне.
// q: t, rain (сила дождя 0..1), w5..w1 (заполнение мерки 0..1 от рекордного уровня), mech (стрелка ветра 0..1), cl (туча на гребне 0..1),
//    curtain (дождь на склоне 0..1)
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, house} from '../kit';

export const NEAR = 0.08;
// уровни, м
const LV = {5: 0.031, 4: 0.305, 3: 1.825, 2: 9.3, 1: 26.47};
const BENCH = [-16, 0, 0], SEAT = 0.46;
const GL = [-16.25, SEAT + 0.005, 0.02]; // стакан
const BK = [-14.7, 0.0, 0.15]; // ведро
const HX = -8; // домик (house: x −10.6..−5.4, фасад z=−1), дверь x = HX − 1.25
const TK3 = {x0: -10.35, x1: -8.15, z0: -0.72, z1: 0.42, h: 2.4};
const TK2 = {x0: -2.2, x1: 6.2, z0: -2.62, z1: -1.4, h: 10.6};
const TK1 = {x0: 10.8, x1: 25.2, z0: -2.62, z1: -1.2, h: 28.2};
export function S(x, z) {
  const d = Math.hypot(x - 4, z + 4), f = sm((d - 70) / 120);
  return f * (2.5 * vnoise(x * 0.015, 1, z * 0.015) + 1.2 * vnoise(x * 0.05, 2, z * 0.05));
}
const mid = (k) => (k.x0 + k.x1) / 2;
export const T = {
  gl: [GL[0], GL[1] + 0.06, GL[2]], glW: [GL[0] + 0.01, GL[1] + 0.02, GL[2] + 0.03],
  bk: [BK[0] + 0.1, 0.3, BK[2] + 0.12], bkW: [BK[0], 0.28, BK[2]],
  t3: [TK3.x0 + 0.4, LV[3], TK3.z1], door: [HX - 1.25, 2.1, -0.9],
  t2: [TK2.x0 + 1.2, LV[2], TK2.z1], roof2: [mid(TK2), 11.6, -6],
  t1: [TK1.x0 + 2, LV[1], TK1.z1], roof1: [18, 27.5, -6],
  sea: [-250, 18, -260], wind: [-120, 55, -280], ridge: [-20, 118, -310], cloud: [-10, 150, -300], slope: [-60, 70, -300],
  ball: [mid(TK1) + 3, LV[1], -1.9],
};
// облёты: hook — вокруг полной девятиэтажки, mid — вокруг бака у двери, fin — обратно к началу хука (петля)
export const ORBITS = {
  hook: {c: [18, 14, -6], r: [62, 50], h: [-6, -2], a: [-45, 55], fov: 42},
  mid: {c: [HX - 1.25, 1.2, -0.2], r: [7.5, 5.5], h: [1.6, 0.9], a: [55, -30], fov: 40},
  fin: {c: [18, 14, -6], r: [50, 62], h: [-2, -6], a: [55, -45], fov: 42},
};
const oEnd = (o) => { const a = o.a[1] * Math.PI / 180; return {pos: [o.c[0] + o.r[1] * Math.sin(a), o.c[1] + o.h[1], o.c[2] + o.r[1] * Math.cos(a)], look: [...o.c], fov: o.fov}; };
export const CAMS = {
  hookEnd: oEnd(ORBITS.hook), midEnd: oEnd(ORBITS.mid),
  wide: {pos: [-27, 3.6, 13], look: [4, 7.5, -6], fov: 42},
  wide2: {pos: [-25, 2.8, 9.5], look: [-11, 2.2, -2], fov: 42},
  st5: {pos: [GL[0] + 0.12, GL[1] + 0.2, 0.42], look: [GL[0], GL[1] + 0.04, GL[2] - 0.02], fov: 40},
  st4: {pos: [BK[0] + 0.35, 1.05, BK[2] + 0.95], look: [BK[0], 0.16, BK[2] - 0.05], fov: 40},
  st3: {pos: [HX + 0.4, 1.9, 6.8], look: [HX - 1.4, 1.3, -0.5], fov: 40},
  st2: {pos: [6.5, 5.5, 25], look: [2.2, 5.4, -3], fov: 42},
  mtn: {pos: [-52, 16, 22], look: [-150, 55, -300], fov: 44},
  mtn2: {pos: [-40, 18, 20], look: [-60, 82, -300], fov: 44},
  st1: {pos: [26, 11, 50], look: [18, 13.5, -3], fov: 42},
  st1b: {pos: [31, 9, 46], look: [18, 14.5, -3], fov: 42},
  cover: {pos: [28, 7, 44], look: [16, 14, -3], fov: 42},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 70; scene.fog.far = 560; }
  const K = makeKit(scene, {lawn: '#6f9a52', lawn2: '#5d8a48', asph: '#4e535e', curb: '#a8a49c', benchW: '#9a6a44', benchM: '#3d4048', bucket: '#9aa6b0',
    brick3: '#b8664c', panel: '#d9d3c8', panel2: '#c4bdb0', winD: '#3a4658', frame: '#5a6470', tapeY: '#ffd23a', dark: '#2f3238', ballO: '#f07a2a',
    mtA: '#6f8a6a', mtB: '#8ea08a', mtTop: '#aab8b0', sea: '#5a86a8', stormA: '#7f8891', stormB: '#9aa3ab', stormC: '#b9c0c6', arrowY: '#ffe08a', roofG: '#6a5a52', lampY: '#ffd98a', carBody: '#c84a3a'});
  const {add, box, cyl, blob, M} = K;

  // ── газон (цвет вершин) и дальние холмы
  { const X0 = -420, X1 = 420, Z0 = 160, Z1 = -240, s = 4, nx = (X1 - X0) / s, nz = (Z0 - Z1) / s, P = [], C = [], I = [], c = new THREE.Color();
    const g1 = new THREE.Color('#6f9a52'), g2 = new THREE.Color('#5d8a48'), hl = new THREE.Color('#7d9470');
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X0 + i * s, z = Z0 - j * s, y = S(x, z) - 0.02; P.push(x, y, z);
      c.copy(g1).lerp(g2, vnoise(x * 0.03, 4, z * 0.03)).lerp(hl, sm((-z - 120) / 120)); C.push(c.r, c.g, c.b); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, cc = a + nx + 1, d = cc + 1; I.push(a, cc, b, b, cc, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.computeVertexNormals(); }
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1})); m.receiveShadow = true; scene.add(m); }
  // дорога, бордюр, тротуар, лужи
  box(300, 0.1, 7, 'asph', 4, 0.05, 6.5, {r: 0.02, mat: {rough: 0.35, metal: 0.1}});
  box(300, 0.2, 0.3, 'curb', 4, 0.1, 2.85, {r: 0.04});
  box(300, 0.12, 2.0, 'curb', 4, 0.06, 1.75, {r: 0.02});
  const pud = []; { const rr = rnd(12); for (const [x, z, r] of [[-20, 5.5, 1.3], [-11, 7.2, 1.8], [-3, 5.0, 1.1], [5, 7.6, 2.2], [14, 5.6, 1.6], [22, 7.0, 1.9], [30, 5.4, 1.2], [-26, 7.4, 1.5]]) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshStandardMaterial({color: '#8fb0c8', roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.7, depthWrite: false}));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.135, z); m.scale.set(1, 0.6 + rr() * 0.3, 1); m.renderOrder = 2; scene.add(m);
    for (let i = 0; i < 3; i++) { const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 24), new THREE.MeshBasicMaterial({color: '#e6eef4', transparent: true, opacity: 0.5, depthWrite: false}));
      ring.rotation.x = -Math.PI / 2; ring.renderOrder = 3; scene.add(ring); pud.push({ring, x: x + (rr() - 0.5) * r, z: z + (rr() - 0.5) * r * 0.5, ph: rr(), r: 0.25 + rr() * 0.3}); } } }

  // ── №5: скамейка и стакан
  { const [bx, , bz] = BENCH;
    for (let i = 0; i < 3; i++) box(1.8, 0.05, 0.12, 'benchW', bx, SEAT - 0.025, bz - 0.15 + i * 0.15, {r: 0.015});
    for (let i = 0; i < 2; i++) box(1.8, 0.1, 0.04, 'benchW', bx, 0.72 + i * 0.16, bz - 0.27, {r: 0.015, rot: [-0.12, 0, 0]});
    for (const s of [-0.75, 0.75]) { box(0.06, SEAT - 0.05, 0.4, 'benchM', bx + s, (SEAT - 0.05) / 2, bz, {r: 0.01}); box(0.05, 0.5, 0.05, 'benchM', bx + s, 0.68, bz - 0.29, {r: 0.01}); } }
  const glassMat = new THREE.MeshStandardMaterial({color: '#e8f4fa', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide});
  const waterMat = new THREE.MeshStandardMaterial({color: '#2f86d8', emissive: '#1d64b0', emissiveIntensity: 0.45, roughness: 0.15, metalness: 0.05, transparent: true, opacity: 0.82, depthWrite: false});
  const waterTop = new THREE.MeshStandardMaterial({color: '#6fb8ec', emissive: '#3f8fd0', emissiveIntensity: 0.4, roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide});
  const glass5 = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.031, 0.1, 24, 1, true), glassMat); glass5.position.set(GL[0], GL[1] + 0.05, GL[2]); glass5.renderOrder = 6; scene.add(glass5);
  { const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.006, 24), glassMat); bot.position.set(GL[0], GL[1] + 0.003, GL[2]); bot.renderOrder = 6; scene.add(bot); }
  const w5 = new THREE.Mesh(new THREE.CylinderGeometry(0.0335, 0.029, 1, 24), waterMat); w5.geometry.translate(0, 0.5, 0); w5.position.set(GL[0], GL[1] + 0.007, GL[2]); w5.renderOrder = 5; scene.add(w5);
  // мерная полоска у стакана: 3 см
  { const g = new THREE.Group(); g.position.set(GL[0] + 0.06, GL[1], GL[2] + 0.01); scene.add(g); box(0.012, 0.1, 0.004, 'tapeY', 0, 0.05, 0, {parent: g, r: 0.001, cast: false, mat: {emissive: true, ei: 0.25}});
    for (let i = 1; i < 10; i++) box(i % 5 ? 0.006 : 0.01, 0.0012, 0.003, 'dark', -0.003, i * 0.01, 0.003, {parent: g, r: 0.0004, cast: false}); }

  // ── №4: ведро
  const bucket = new THREE.Group(); bucket.position.set(BK[0], 0.12, BK[2]); scene.add(bucket);
  add(new THREE.CylinderGeometry(0.155, 0.12, 0.31, 24, 1, true), 'bucket', 0, 0.155, 0, {parent: bucket, mat: {rough: 0.35, metal: 0.5, side: THREE.DoubleSide, smooth: true}});
  cyl(0.12, 0.12, 0.012, 'bucket', 0, 0.006, 0, {parent: bucket, seg: 24, mat: {rough: 0.4, metal: 0.5}});
  for (const y of [0.08, 0.22]) add(new THREE.TorusGeometry(0.12 + 0.035 * y / 0.31, 0.005, 5, 32), 'bucket', 0, y, 0, {parent: bucket, rot: [Math.PI / 2, 0, 0], cast: false, mat: {rough: 0.4, metal: 0.5}});
  add(new THREE.TorusGeometry(0.157, 0.007, 6, 32), 'bucket', 0, 0.31, 0, {parent: bucket, rot: [Math.PI / 2, 0, 0], mat: {rough: 0.4, metal: 0.5}});
  add(new THREE.TorusGeometry(0.155, 0.005, 5, 24, Math.PI), 'benchM', 0, 0.31, 0, {parent: bucket, rot: [0, 0.4, -0.5], cast: false});
  const w4 = new THREE.Mesh(new THREE.CircleGeometry(1, 28), waterTop); w4.rotation.x = -Math.PI / 2; w4.renderOrder = 5; bucket.add(w4);
  const spill = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshStandardMaterial({color: '#8fb6d0', roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.6, depthWrite: false}));
  spill.rotation.x = -Math.PI / 2; spill.position.set(BK[0], 0.135, BK[2]); spill.renderOrder = 2; scene.add(spill);

  // ── стеклянные баки-«аквариумы»
  const mkTank = (k, o, tick) => {
    const W = o.x1 - o.x0, D = o.z1 - o.z0, cx = (o.x0 + o.x1) / 2, cz = (o.z0 + o.z1) / 2, fr = Math.max(0.06, W * 0.006);
    const gl = new THREE.Mesh(new THREE.BoxGeometry(W, o.h, D), glassMat); gl.position.set(cx, o.h / 2 + 0.16, cz); gl.renderOrder = 6; scene.add(gl);
    for (const x of [o.x0, o.x1]) for (const z of [o.z0, o.z1]) box(fr, o.h, fr, 'frame', x, o.h / 2 + 0.16, z, {r: fr * 0.2, mat: {rough: 0.4, metal: 0.5}});
    for (const y of [0.16, o.h + 0.16]) for (const z of [o.z0, o.z1]) box(W, fr, fr, 'frame', cx, y, z, {r: fr * 0.2, mat: {rough: 0.4, metal: 0.5}});
    box(W + 0.3, 0.16, D + 0.3, 'curb', cx, 0.08, cz, {r: 0.03});
    const wg = new THREE.BoxGeometry(W - 0.08, 1, D - 0.08); wg.translate(0, 0.5, 0); const wm = new THREE.Mesh(wg, waterMat); wm.position.set(cx, 0.2, cz); wm.renderOrder = 5; scene.add(wm);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.1, D - 0.1), waterTop); top.rotation.x = -Math.PI / 2; top.renderOrder = 5; scene.add(top); top.position.set(cx, 0.2, cz);
    // линейка на переднем левом ребре
    const rw = Math.max(0.12, W * 0.025), rx = o.x0 + rw / 2 + fr, rz = o.z1 + 0.04;
    box(rw, o.h, 0.03, 'tapeY', rx, o.h / 2 + 0.16, rz, {r: 0.005, cast: false, mat: {emissive: true, ei: 0.25}});
    for (let y = tick; y < o.h - 1e-3; y += tick) box(rw * (Math.round(y / tick) % 5 ? 0.45 : 0.8), Math.max(0.025, rw * 0.12), 0.02, 'dark', rx - rw * 0.2, 0.2 + y, rz + 0.025, {r: 0.004, cast: false});
    // плавающий мяч
    const br = Math.max(0.12, W * 0.025); const ball = add(new THREE.SphereGeometry(br, 16, 10), 'ballO', cx + W * 0.2, 0, cz, {mat: {rough: 0.5, smooth: true}});
    return (f) => { const L = Math.max(0.002, LV[k] * f); wm.scale.y = L; wm.visible = top.visible = f > 0.002; top.position.y = 0.2 + L + 0.004; ball.position.y = 0.2 + L + br * 0.35; ball.visible = f > 0.03; };
  };

  // ── №3: домик с дверью
  house(K, HX, -6, -1, {});
  const set3 = mkTank(3, TK3, 0.25);

  // ── №2: трёхэтажка (кирпич, 3 этажа по 3,2 м, двускатная крыша)
  const bld = (x0, x1, z0, z1, fl, fh, wall, nw, roof) => {
    const W = x1 - x0, D = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, H = fl * fh;
    box(W, H, D, wall, cx, H / 2, cz, {r: 0.08});
    const wr = rnd(fl * 7 + nw);
    for (let f = 0; f < fl; f++) for (let i = 0; i < nw; i++) { const x = x0 + W * (i + 0.5) / nw, y = f * fh + fh * 0.55, lit = wr() < 0.45;
      box(W / nw * 0.5, fh * 0.48, 0.16, 'white', x, y, z1 + 0.02, {cast: false, r: 0.03});
      box(W / nw * 0.42, fh * 0.4, 0.1, lit ? 'lampY' : 'winD', x, y, z1 + 0.08, {cast: false, r: 0.02, mat: lit ? {emissive: true, win: true, ei: 0.8} : {rough: 0.2, metal: 0.3}});
      if (f) box(W / nw * 0.56, 0.08, 0.3, 'curb', x, y - fh * 0.27, z1 + 0.15, {cast: false, r: 0.02}); }
    if (roof === 'pitch') { const sh = new THREE.Shape(); sh.moveTo(-D / 2 - 0.4, 0); sh.lineTo(D / 2 + 0.4, 0); sh.lineTo(0, 3); sh.closePath();
      const m = add(new THREE.ExtrudeGeometry(sh, {depth: W + 0.6, bevelEnabled: false}), 'roof', x0 - 0.3, H, cz); m.rotation.y = Math.PI / 2; m.position.set(x0 - 0.3, H + 0.02, cz);
      box(0.9, 2.2, 0.9, 'brick', x1 - 1.5, H + 2.2, cz - 1, {r: 0.04}); }
    else { box(W + 0.2, 0.8, 0.3, wall, cx, H + 0.4, z1 - 0.15, {r: 0.04}); box(W + 0.2, 0.8, 0.3, wall, cx, H + 0.4, z0 + 0.15, {r: 0.04});
      box(0.3, 0.8, D - 0.6, wall, x0 + 0.05, H + 0.4, cz, {r: 0.04}); box(0.3, 0.8, D - 0.6, wall, x1 - 0.05, H + 0.4, cz, {r: 0.04});
      box(3.2, 2.6, 3.2, 'panel2', cx + 2, H + 1.3, cz - 1, {r: 0.05}); cyl(0.05, 0.05, 4, 'benchM', cx - 4, H + 2, cz, {seg: 5}); box(1.4, 0.05, 0.05, 'benchM', cx - 4, H + 3.6, cz, {cast: false}); }
    // водосток
    cyl(0.09, 0.09, H, 'frame', x1 - 0.25, H / 2, z1 + 0.15, {seg: 8, mat: {rough: 0.4, metal: 0.5}});
    return H;
  };
  bld(-2, 6, -11, -3, 3, 3.2, 'brick3', 4, 'pitch');
  const set2 = mkTank(2, TK2, 1);
  // ── №1: девятиэтажка (панели 9 × 2,9 м)
  bld(11, 25, -15, -3, 9, 2.9, 'panel', 6, 'flat');
  // швы панелей — выступающие пояса
  for (let f = 1; f < 9; f++) box(14.1, 0.1, 0.12, 'panel2', 18, f * 2.9, -2.93, {cast: false, r: 0.02});
  const set1 = mkTank(1, TK1, 1);

  // ── улица: фонари, деревья, машина, дальние дома
  for (const x of [-21, -4, 9, 27]) { cyl(0.07, 0.09, 5.2, 'benchM', x, 2.6, 2.3, {seg: 7}); box(0.9, 0.08, 0.12, 'benchM', x + 0.4, 5.15, 2.3, {cast: false});
    add(new THREE.SphereGeometry(0.2, 10, 8), 'lampY', x + 0.8, 5.0, 2.3, {cast: false, mat: {emissive: true, win: true, ei: 1.2}}); }
  { const rr = rnd(31); for (const [tx, tz, s] of [[-23, -5, 1.1], [-13, -8, 1.0], [8.5, -9, 1.2], [29, -8, 1.3], [-30, -14, 1.2], [34, -20, 1.1]]) { const t = K.tree(tx, S(tx, tz), tz, 3.6 * s, 1.6 * s, 700 + tx); t.g.rotation.y = rr() * 6; } }
  { const car = new THREE.Group(); car.position.set(-1, 0.1, 6.2); car.rotation.y = 0.05; scene.add(car);
    box(3.9, 0.6, 1.72, 'carBody', 0, 0.66, 0, {parent: car, r: 0.16, mat: {rough: 0.3, metal: 0.2}}); box(2.1, 0.55, 1.56, 'carBody', -0.25, 1.19, 0, {parent: car, r: 0.16, mat: {rough: 0.3, metal: 0.2}});
    for (const s of [-1, 1]) box(1.8, 0.4, 0.04, 'glassDark', -0.25, 1.21, s * 0.785, {parent: car, r: 0.02, cast: false});
    for (const wx of [-1.25, 1.25]) for (const s of [-1, 1]) cyl(0.34, 0.34, 0.24, 'tyre', wx, 0.36, s * 0.78, {parent: car, seg: 12, rot: [Math.PI / 2, 0, 0]}); }
  { const rr = rnd(77); for (let i = 0; i < 9; i++) { const x = -70 + i * 17 + rr() * 6, z = -45 - rr() * 30; const g = new THREE.Group(); g.position.set(x, S(x, z), z); g.scale.setScalar(1.6 + rr() * 0.6); g.rotation.y = (rr() - 0.5) * 0.5; scene.add(g); house(K, 0, -3, 3, {parent: g, wall: i % 3 ? 'wall' : 'stone'}); } }

  // ── горы, море слева, туча на гребне, стрелка ветра, занавес дождя
  { const X0 = -460, X1 = 460, n = 92, P = [], I = []; const zf = -270, zb = -360;
    const hh = (x) => 115 * Math.exp(-Math.pow((x + 20) / 210, 2)) + 18 * vnoise(x * 0.02, 3, 1) + 25 * Math.exp(-Math.pow((x - 230) / 120, 2));
    for (let i = 0; i <= n; i++) { const x = X0 + (X1 - X0) * i / n, h = Math.max(8, hh(x)); P.push(x, -2, zf + 30, x, h * 0.45, zf - 10 + 8 * vnoise(x * 0.05, 1, 2), x, h, zf - 45, x, h * 0.6, zb); }
    for (let i = 0; i < n; i++) for (let r = 0; r < 3; r++) { const a = i * 4 + r, b = a + 4; I.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    const C = []; const c = new THREE.Color(), A = new THREE.Color('#6f8a6a'), B = new THREE.Color('#8ea08a'), Tp = new THREE.Color('#9fb0a6');
    for (let i = 0; i < P.length / 3; i++) { const y = P[i * 3 + 1]; c.copy(A).lerp(B, vnoise(P[i * 3] * 0.03, 7, i % 4)).lerp(Tp, sm((y - 60) / 60)); C.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide})); m.receiveShadow = false; scene.add(m); }
  { const sea = new THREE.Mesh(new THREE.PlaneGeometry(260, 140), new THREE.MeshStandardMaterial({color: '#5a86a8', roughness: 0.2, metalness: 0.2})); sea.rotation.x = -Math.PI / 2; sea.position.set(-330, 0.6, -230); scene.add(sea); }
  const cloudG = new THREE.Group(); scene.add(cloudG);
  { const rr = rnd(55); const puff = (x, y, z, r, role) => add(blob(r, 600 + x + y, 0.1, 1.1, 1.25, 0.7, 1, 2), role, x, y, z, {parent: cloudG, cast: false, recv: false, mat: {smooth: true, emissive: true, ei: 0.4}});
    for (let i = 0; i < 16; i++) puff(lerp(-150, 110, rr()), 130 + rr() * 35, -275 - rr() * 40, 26 + rr() * 16, i % 3 ? 'stormB' : 'stormC');
    for (let i = 0; i < 8; i++) puff(lerp(-260, 200, rr()), 175 + rr() * 30, -330 - rr() * 30, 40 + rr() * 16, 'stormA'); }
  const curtainTex = (() => { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256; const c = cv.getContext('2d'); const gr = c.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, 'rgba(120,130,140,0.85)'); gr.addColorStop(0.7, 'rgba(120,130,140,0.45)'); gr.addColorStop(1, 'rgba(120,130,140,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 256);
    const rr = rnd(5); c.fillStyle = 'rgba(200,210,220,0.25)'; for (let i = 0; i < 26; i++) c.fillRect(rr() * 128, 0, 3 + rr() * 5, 256);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const curtains = []; for (const [x, w] of [[-110, 60], [-70, 55], [-35, 50]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 110), new THREE.MeshBasicMaterial({map: curtainTex, transparent: true, depthWrite: false, opacity: 0}));
    m.position.set(x, 70, -262 + (x + 110) * 0.05); m.renderOrder = 4; scene.add(m); curtains.push(m); }
  const arrowG = new THREE.Group(); scene.add(arrowG);
  const wpts = [[-330, 16, -232], [-240, 20, -245], [-160, 40, -262], [-90, 80, -268], [-40, 118, -268], [-5, 138, -262]].map((p) => new THREE.Vector3(...p));
  const wcurve = new THREE.CatmullRomCurve3(wpts);
  const arrowTube = add(new THREE.TubeGeometry(wcurve, 120, 5, 8), 'arrowY', 0, 0, 0, {parent: arrowG, cast: false, recv: false, mat: {emissive: true, ei: 0.55}});
  const arrowHead = add(new THREE.ConeGeometry(11, 20, 10), 'arrowY', 0, 0, 0, {parent: arrowG, cast: false, recv: false, mat: {emissive: true, ei: 0.55}});
  arrowTube.geometry.setDrawRange(0, 0);
  const tubeIdx = arrowTube.geometry.index.count;

  // ── дождь: крупный по улице + мелкий медленный у скамейки и ведра (крупный план)
  const mkRain = (n, box3, len, wdt, speed, op, seed, skip) => {
    const g = new THREE.BoxGeometry(wdt, len, wdt); const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({color: '#dde8f0', transparent: true, opacity: op, depthWrite: false}), n);
    m.renderOrder = 7; m.frustumCulled = false; scene.add(m); const rr = rnd(seed), D = [];
    for (let i = 0; i < n; i++) { let x, z; do { x = lerp(box3[0], box3[1], rr()); z = lerp(box3[4], box3[5], rr()); } while (skip && skip(x, z)); D.push([x, z, rr(), 0.85 + rr() * 0.3]); }
    const mt = new THREE.Matrix4(), H = box3[3] - box3[2];
    return (t, k) => { const c = Math.floor(n * Math.max(0, Math.min(1, k))); m.count = c; m.visible = c > 0;
      for (let i = 0; i < c; i++) { const d = D[i], y = box3[2] + H * (1 - ((t * speed * d[3] / H + d[2]) % 1)); mt.makeTranslation(d[0] + 0.1 * (y - box3[2]) / H, y, d[1]); m.setMatrixAt(i, mt); }
      m.instanceMatrix.needsUpdate = true; };
  };
  const rainBig = mkRain(9000, [-34, 36, 0, 32, -18, 14], 0.7, 0.025, 7, 0.32, 3, (x, z) => (x > -18 && x < -13 && z > -1.2 && z < 2.5));
  const rainSmall = mkRain(900, [-17.4, -13.8, 0, 1.6, -1.4, 0.0], 0.09, 0.004, 2.2, 0.4, 4);
  const set5 = (f) => { const L = Math.max(0.001, LV[5] * f); w5.scale.y = L; w5.visible = f > 0.01; };
  const set4 = (f) => { const L = Math.min(0.302, LV[4] * f); const r = 0.12 + 0.035 * L / 0.31; w4.scale.set(r - 0.003, r - 0.003, 1); w4.position.y = Math.max(0.014, L); w4.visible = f > 0.01; };

  const animate = (q) => {
    const t = q.t ?? 0, rain = q.rain ?? 1;
    rainBig(t, rain); rainSmall(t, rain);
    pud.forEach((p) => { const u = ((t * 0.9 + p.ph) % 1); p.ring.position.set(p.x, 0.14, p.z); p.ring.scale.setScalar(0.05 + p.r * u); p.ring.material.opacity = 0.5 * (1 - u) * rain; p.ring.visible = rain > 0.05; });
    set5(sm(q.w5 ?? 0)); set4(sm(q.w4 ?? 0)); set3(sm(q.w3 ?? 0)); set2(sm(q.w2 ?? 0)); set1(sm(q.w1 ?? 0));
    { const s = sm(((q.w4 ?? 0) - 0.97) / 0.03); spill.visible = s > 0.01; spill.scale.set(0.16 + 0.35 * s, 0.16 + 0.28 * s, 1); }
    { const m = q.mech ?? 0, ma = q.ma ?? 1; arrowG.visible = m > 0.005 && ma > 0.01; arrowTube.material.transparent = arrowHead.material.transparent = true; arrowTube.material.opacity = arrowHead.material.opacity = ma; const u = Math.max(0.02, Math.min(1, m)); arrowTube.geometry.setDrawRange(0, Math.floor(tubeIdx * u / 6) * 6);
      const p = wcurve.getPointAt(u), d = wcurve.getTangentAt(u); arrowHead.position.copy(p).addScaledVector(d, 8); arrowHead.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); }
    { const c = sm(q.cl ?? 1); cloudG.position.set(-170 * (1 - c), 10 * (1 - c), 0); }
    { const cu = sm(q.curtain ?? 0); curtains.forEach((m, i) => { m.material.opacity = 0.75 * sm(cu * 1.6 - i * 0.3); m.visible = m.material.opacity > 0.01; }); }
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
