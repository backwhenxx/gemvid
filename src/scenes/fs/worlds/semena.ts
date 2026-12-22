// @ts-nocheck
// Мир «Семенохранилище» (22.12, «Энциклопедия!»): Шпицберген, полярная ночь. 1 ед. = 2 м. Постоянный разрез горы по z=0.
// Слева — фьорд и цветные дома города, дорога с фонарями на террасу; из склона торчит бетонный клин входа (световая
// инсталляция на торце и крыше), за ним тоннель (около 100 м) с лампами, в конце три зала с полками; занят средний.
// Холодильная машина с вентилятором стоит в пустом третьем зале, труба холода идёт под потолком. Вокруг залов — вечная мерзлота.
// q: t, door (двери входа 0..1), cartX (x тележки), load (ящики на тележке 0..1), lit (лампы тоннеля и залов по очереди 0..1),
//    pw (ток 0..1: окна города, фонари, лампы, инсталляция), fill (ящики среднего зала 0..1), take (ящики, увезённые в Сирию 0..1),
//    lens (лупа с семенами 0..1), tIn (°C на градуснике), fs (момент остановки вентилятора, абсолютное t), perm (мерзлота 0..1)
import * as THREE from 'three';
import {makeKit, cutFace, hills, house, rnd, sm, lerp, hash3, vnoise} from '../kit';

export const NEAR = 1;
const cl = (v) => Math.min(1, Math.max(0, v));
const DS = THREE.DoubleSide;
const FY = 9.6, TX0 = -6, TX1 = 32, TCE = 13.4, HX0 = 32, HX1 = 57, HCE = 16.6, HZ = -7;
const PX = -18.3; // торец входа
const base = (x) => (x < -62 ? lerp(-2, 1.5, sm((x + 76) / 14)) : 1.5 + 38.5 * sm((x + 36) / 66));
export function S(x, z) {
  const wT = sm((x + 46) / 8) * (x < -18 ? 1 : 1 - sm((x + 18) / 3)) * sm((z + 16) / 4);
  let y = lerp(base(x), FY, wT);
  const back = sm((-z - 30) / 40);
  y += (x > -60 ? 1 : 0.3) * 1.2 * vnoise(x * 0.06, 1, z * 0.06) * sm((-z - 3) / 6) + back * 8 * (0.5 + 0.5 * Math.sin(x * 0.03 + 1.2)) * sm((x + 50) / 30);
  return y;
}
const surf0 = (x) => S(x, 0);
// пласты: песчаник, сланец, алевролит и тонкие угольные прослойки (Шпицберген — угольный остров)
const TH = [['sand1', 2.6], ['shale', 1.8], ['coal', 0.5], ['silt', 2.2], ['sand2', 3.0], ['shale', 1.6], ['sand1', 2.4], ['coal', 0.4], ['silt', 2.8], ['sand2', 2.2], ['shale', 2.0], ['sand1', 3.0], ['silt', 2.6], ['shale', 1.8], ['sand2', 2.6], ['deep', 60]];
const TOPS = []; { let y = 37; for (const [, h] of TH) { TOPS.push(y); y -= h; } TOPS.push(y); }
const LV = (k, x) => (k === 1 ? surf0(x) - 0.7 : k === 2 ? surf0(x) - 1.6 : TOPS[k - 2] + 0.05 * x);
const LAYERS = ['snowL', 'scree', ...TH.map((v) => v[0])];
const bound = (k, x) => { let y = surf0(x); for (let i = 1; i <= k; i++) y = Math.min(y, LV(i, x) + (i > 1 ? 0.25 * Math.sin(x * 0.21 + i * 1.7) : 0)); return y; };
const HOLES = [{x0: TX0, x1: TX1 + 0.01, y0: FY - 0.4, y1: TCE + 0.4}, {x0: HX0, x1: HX1, y0: FY - 0.4, y1: HCE + 0.4}];
const HALLS = [[32.25, 40.05], [40.45, 48.3], [48.7, 56.75]];
const ZC = -1.1; // путь тележки

export const T = {
  portal: [PX + 2, 15.2, 2.4], door: [PX - 0.05, 11, 0], art: [PX + 1, 14.6, 2.4], town: [-52, 4.5, -8], tunnel: [10, TCE - 0.4, -1.5],
  hall1: [36.1, HCE - 0.8, -2.5], hall2: [44.4, HCE - 0.8, -2.5], hall3: [52.7, HCE - 0.8, -2.5], boxes: [43.2, 12.6, -3.4],
  machine: [50.8, 12.2, -1.6], fan: [50.8, 10.9, -0.9], thermo: [46.9, 15.4, -6.9], perm: [60, 24, 0.1], rock: [20, 26, 0.1], cart: [0, 11, ZC],
};
export const CAMS = {
  c1: {pos: [-30.97, 13.5, 12.08], look: [-17, 12, -0.5], fov: 44},
  c1b: {pos: [-28.6, 13.1, 9.6], look: [-17, 11.9, -0.5], fov: 44},
  wide: {pos: [-44, 31, 66], look: [-10, 15, -8], fov: 46},
  wedgeV: {pos: [-15, 21, 30], look: [-12, 14.5, -1], fov: 44},
  tunA: {pos: [2, 12.4, 10.5], look: [3, 11.6, -1.5], fov: 44},
  tunB: {pos: [29, 12.6, 10.5], look: [30, 11.8, -1.5], fov: 44},
  hallsW: {pos: [44.5, 15.2, 34], look: [44.5, 13.2, -3], fov: 50},
  shelf: {pos: [43.6, 12.6, 10], look: [43.6, 12.1, -4], fov: 42},
  lens: {pos: [44.2, 12.4, 6.2], look: [44.2, 12.3, -1], fov: 42},
  cold: {pos: [48.299, 14.5, 15.711], look: [45, 14, -3], fov: 46},
  coldB: {pos: [48.6, 13.6, 13], look: [48.6, 13.1, -3], fov: 46},
  gate2: {pos: [-26, 12.3, 6.5], look: [-17.5, 11.6, -0.8], fov: 44},
  permW: {pos: [42, 17.5, 42], look: [42, 15.5, -2], fov: 50},
  permW2: {pos: [39, 18.5, 46], look: [40, 16, -2], fov: 50},
  thermo: {pos: [46.6, 14.6, 9], look: [46.8, 14.4, -6], fov: 44},
  shelf2: {pos: [42.4, 12.8, 12], look: [42.8, 12, -3], fov: 44},
  gate: {pos: [-27.5, 12.6, 8.5], look: [-17.5, 11.6, -0.8], fov: 44},
  cover: {pos: [-31.5, 14.5, 13.5], look: [-15, 13, -1], fov: 46},
};
export const ORBITS = {
  mid: {c: [45, 14, -3], r: [42, 19], h: [9, 0.5], a: [-30, 10], fov: 46},
  fin: {c: [-17, 12, -0.5], r: [42, 18.8], h: [16, 1.5], a: [40, -48], fov: 44},
};
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return {t, c}; };

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 140; scene.fog.far = 420; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -80; c.right = 80; c.top = 80; c.bottom = -80; c.far = 300; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, {snowL: '#e9eef4', scree: '#8f8a86', sand1: '#c9a97f', shale: '#727080', coal: '#37353d', silt: '#a09280', sand2: '#b48f6a', deep: '#615d6a',
    snowG: '#e3eaf2', rockO: '#6c6a74', concrete: '#bdb8b0', concD: '#8f8b86', frost: '#e4ebf1', floorC: '#a9a7a3', rack: '#6f7782', steel: '#9aa4ae', dark: '#1d2026',
    wallR: '#b9453a', wallY: '#e0b24a', wallG: '#5f8f6a', wallB: '#4f78a8', wallW: '#d9d2c4', hillFar: '#c9d3e0', hillMid: '#dfe6ee',
    boxK: '#2b2d33', boxG: '#5a5f6b', boxR: '#a33b32', boxB: '#3f6aa0', boxW: '#e3ded2', boxY: '#c9a640', wheel: '#2e3038', cartC: '#c6542c', fanC: '#3d4450', pipeC: '#5b8fd0', roadC: '#7d808a', perm: '#7fc4ee'});
  const {add, box, cyl, blob, fir, cloud, M} = K;

  // ── разрез горы слоями (с дырами под тоннель и залы) и камни на срезе
  cutFace(K, LAYERS, bound, -130, 130, HOLES, 0, 0.5);
  { const r = rnd(5); for (let i = 0, n = 0; i < 600 && n < 40; i++) { const x = lerp(-60, 90, r()), y = lerp(-20, 36, r()), rr = 0.3 + r() * 0.5;
    if (y > bound(1, x) - 1.2 || y < -25) continue; if (x > TX0 - 2 && x < HX1 + 2 && y > FY - 2.5 && y < HCE + 2.5) continue;
    add(blob(rr, n, 0.25, 1.3, 1.4, 0.7, 0.5), r() < 0.5 ? 'scree' : 'deep', x, y, 0.06, {cast: false, rot: [0, 0, r() * 3]}); n++; } }
  // ── поверхность горы и города (за плоскостью z=0)
  { const xs = [], zs = []; for (let x = -130; x <= 130 + 1e-6; x += 1.5) xs.push(x); for (let z = 0; z >= -110 - 1e-6; z -= z > -20 ? 1.0 : 2.5) zs.push(z);
    const P = [], I = []; for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) P.push(xs[i], S(xs[i], zs[j]) + (j > 0 ? (hash3(i, j, 3) - 0.5) * 0.25 : 0), zs[j]);
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + 1, c = a + xs.length, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const ng = g.toNonIndexed(); ng.computeVertexNormals();
    const m = new THREE.Mesh(ng, M('snowG')); m.receiveShadow = true; scene.add(m); }
  // столовые горы за фьордом и позади
  hills(K, 'hillMid', -110, -170, (x, z) => 14 + 22 * sm((-z - 112) / 18) * (0.75 + 0.25 * Math.sin(x * 0.05 + 0.4)) + 1.5 * vnoise(x * 0.08, 0, z * 0.08), 4);
  hills(K, 'hillFar', -175, -260, (x, z) => 20 + 34 * sm((-z - 180) / 25) * (0.7 + 0.3 * Math.sin(x * 0.03 + 2.1)), 6);
  // фьорд: вода сверху и срез воды
  const seaM = new THREE.MeshStandardMaterial({color: '#3c6f9c', roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.92, depthWrite: false});
  { const g = new THREE.PlaneGeometry(200, 112); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, seaM); m.position.set(-166, 0, -56); m.renderOrder = 3; scene.add(m); }
  { const g = new THREE.PlaneGeometry(64, 2.3); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({color: '#3f78a8', roughness: 0.6})); m.position.set(-98, -1.15, 0.12); scene.add(m); }

  // ── город: цветные дома на сваях, окна гаснут без тока
  const townWin = new THREE.MeshStandardMaterial({color: '#ffd27a', emissive: new THREE.Color('#ffc65a'), emissiveIntensity: 1.6, roughness: 1});
  { const r = rnd(41), walls = ['wallR', 'wallY', 'wallG', 'wallB', 'wallW'];
    for (let i = 0, n = 0; i < 80 && n < 16; i++) { const x = lerp(-67, -49, r()), z = lerp(-34, -6, r()); if (n > 0 && i % 3 === 1 && z > -10) continue;
      const g = new THREE.Group(); g.position.set(x, S(x, z) + 0.3, z); g.rotation.y = (r() < 0.5 ? 0 : Math.PI / 2) + (r() - 0.5) * 0.2; g.scale.setScalar(0.55); scene.add(g);
      house(K, 0, -2.6, 2.6, {parent: g, wall: walls[n % 5], snow: true});
      g.traverse((o) => { if (o.isMesh && o.material.emissive && o.material.userData.win) o.material = townWin; }); n++; } }
  // дорога с фонарями от города к террасе
  const lampM = new THREE.MeshStandardMaterial({color: '#ffe2a0', emissive: new THREE.Color('#ffd27a'), emissiveIntensity: 2.2});
  for (let i = 0; i < 9; i++) { const x = -42 + i * 2.8, z = -4.2, y = S(x, z); cyl(0.07, 0.09, 2.6, 'steel', x, y + 1.3, z, {seg: 6}); add(new THREE.SphereGeometry(0.22, 10, 8), 'lamp', x, y + 2.7, z, {material: lampM, cast: false}); }
  { const pts = []; for (let i = 0; i <= 40; i++) { const x = -44 + i * 0.66; pts.push([x, S(x, -6) + 0.08, -6]); }
    const g = new THREE.BufferGeometry(), P = []; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]]; P.push(a[0], a[1], -7, b[0], b[1], -7, a[0], a[1], -5, b[0], b[1], -7, b[0], b[1], -5, a[0], a[1], -5); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); const m = add(g, 'roadC', 0, 0.06, 0, {cast: false}); m.material.side = DS; }

  // ── вход: бетонный клин, торчащий из склона; двери; световая инсталляция на торце и крыше
  { const sh = new THREE.Shape(); sh.moveTo(PX, FY - 0.4); sh.lineTo(PX, 14.6); sh.lineTo(TX0, 20.5); sh.lineTo(TX0, FY - 0.4); sh.closePath();
    add(new THREE.ExtrudeGeometry(sh, {depth: 4.8, bevelEnabled: false}), 'concrete', 0, 0, -2.4, {}); }
  box(0.25, 0.3, 4.9, 'concD', PX + 0.1, FY - 0.05, 0, {r: 0.04});
  const doorL = box(0.12, 2.7, 1.3, 'steel', PX - 0.12, FY + 1.35, -0.65, {r: 0.02}), doorR = box(0.12, 2.7, 1.3, 'steel', PX - 0.12, FY + 1.35, 0.65, {r: 0.02});
  box(0.02, 2.6, 2.5, 'dark', PX - 0.035, FY + 1.33, 0, {cast: false, r: 0.005});
  const artM = new THREE.MeshStandardMaterial({color: '#cfeff2', emissive: new THREE.Color('#bfe9ee'), emissiveIntensity: 0.9, roughness: 0.4});
  const artG = new THREE.Group(); scene.add(artG);
  { const g = new THREE.OctahedronGeometry(0.22, 0); for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(g, artM); m.scale.set(0.5, 1.3, 1); m.position.set(PX - 0.12, 12.75 + j * 0.55, -2.0 + i * 0.5 + (j % 2) * 0.25); artG.add(m); }
    const k = (20.5 - 14.6) / (TX0 - PX); for (let i = 0; i < 18; i++) { const x = PX + 0.6 + (i % 6) * 1.0, y = 14.6 + (x - PX) * k + 0.18; const m = new THREE.Mesh(g, artM); m.scale.set(1, 0.5, 1); m.position.set(x, y, -1.5 + Math.floor(i / 6) * 1.5); m.rotation.z = Math.atan(k); artG.add(m); } }

  // ── тоннель: пол, задняя стена, потолок, рёбра обделки, лампы
  const cut = {cast: false};
  box(TX1 - TX0, 0.4, 2.15, 'floorC', (TX0 + TX1) / 2, FY - 0.2, -1.175, cut);
  box(TX1 - TX0, TCE - FY, 0.25, 'concrete', (TX0 + TX1) / 2, (FY + TCE) / 2, -2.33, cut);
  box(TX1 - TX0, 0.4, 2.4, 'concrete', (TX0 + TX1) / 2, TCE + 0.2, -1.25, cut);
  for (let x = TX0 + 1.5; x < TX1; x += 3) { box(0.3, TCE - FY, 0.12, 'concD', x, (FY + TCE) / 2, -2.15, cut); box(0.3, 0.12, 2.1, 'concD', x, TCE - 0.06, -1.15, cut); }
  const lamps = []; const lampGeo = new THREE.BoxGeometry(0.9, 0.1, 0.35);
  const mkLamp = (x, y, z) => { const m = new THREE.Mesh(lampGeo, new THREE.MeshStandardMaterial({color: '#fff3d6', emissive: new THREE.Color('#ffe9b8'), emissiveIntensity: 0})); m.position.set(x, y, z); scene.add(m); lamps.push(m); };
  for (let x = TX0 + 3; x < TX1; x += 3) mkLamp(x, TCE - 0.17, -1.1);
  // ── залы: пол, потолок, задняя стена, торцы, перегородки, инеевые стены
  box(HX1 - HX0, 0.4, -HZ - 0.05, 'floorC', (HX0 + HX1) / 2, FY - 0.2, HZ / 2 - 0.025, cut);
  box(HX1 - HX0, 0.4, -HZ + 0.25, 'concrete', (HX0 + HX1) / 2, HCE + 0.2, HZ / 2 - 0.15, cut);
  box(HX1 - HX0, HCE - FY, 0.25, 'frost', (HX0 + HX1) / 2, (FY + HCE) / 2, HZ - 0.125, cut);
  box(0.25, HCE - FY, -HZ - 0.05, 'frost', HX1 - 0.125, (FY + HCE) / 2, HZ / 2 - 0.025, cut);
  box(0.25, HCE - TCE - 0.4, -HZ - 0.05, 'frost', HX0 + 0.125, (TCE + 0.4 + HCE) / 2, HZ / 2 - 0.025, cut);
  box(0.25, TCE + 0.4 - FY, -HZ - 2.45, 'frost', HX0 + 0.125, (FY + TCE + 0.4) / 2, (HZ - 2.45) / 2, cut);
  for (const x of [40.25, 48.5]) box(0.4, HCE - FY, -HZ - 2.6, 'frost', x, (FY + HCE) / 2, (HZ - 2.6) / 2, cut);
  for (const [a, b] of HALLS) for (let i = 0; i < 2; i++) mkLamp(lerp(a, b, 0.3 + i * 0.4), HCE - 0.17, -2.6);
  // стеллажи во всех залах (пустые в 1 и 3), ящики — только во втором
  const boxes = []; const bG = K.rbox(0.85, 0.55, 0.7, 0.03);
  const boxRoles = ['boxK', 'boxG', 'boxK', 'boxR', 'boxK', 'boxB', 'boxG', 'boxW', 'boxK', 'boxY'];
  const rr = rnd(13);
  HALLS.forEach(([a, b], hi) => {
    for (const [zc, nl] of [[-6.35, 4], [-3.55, 2]]) {
      const x0 = a + 0.3, x1 = b - 0.3;
      for (let px = x0; px <= x1 + 1e-6; px += (x1 - x0) / 4) for (const dz of [-0.42, 0.42]) box(0.08, 1.3 * (nl - 1) + 0.75, 0.08, 'rack', px, FY + (1.3 * (nl - 1) + 0.75) / 2, zc + dz, {r: 0.01, cast: false});
      for (let l = 0; l < nl; l++) { const y = FY + 0.08 + l * 1.3; box(x1 - x0 + 0.1, 0.06, 0.92, 'rack', (x0 + x1) / 2, y, zc, {r: 0.01, cast: false});
        if (hi !== 1) continue;
        for (let i = 0; i < 7; i++) { const x = x0 + 0.5 + i * ((x1 - x0 - 1) / 6); const m = add(bG, boxRoles[Math.floor(rr() * boxRoles.length)], x, y + 0.32, zc, {cast: false});
          boxes.push({m, x, y: y + 0.32, z: zc, ord: rr(), syr: zc > -4 && l === 0 && i < 4}); } }
    }
  });
  boxes.sort((u, v) => u.ord - v.ord);
  // градусник над стеллажом во втором зале
  const thermo = (() => { const {t, c} = canvasTex(200, 330, () => {}); const g = new THREE.Group(); g.position.set(46.9, 15.35, HZ + 0.08); scene.add(g);
    box(1.05, 1.62, 0.06, 'dark', 0, 0, -0.04, {parent: g, r: 0.02});
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.52), new THREE.MeshBasicMaterial({map: t})); g.add(face);
    let last = null; const draw = (v) => { const r = Math.round(v); if (r === last) return; last = r; const ctx = c.getContext('2d'); ctx.fillStyle = '#fbf6ec'; ctx.fillRect(0, 0, 200, 330);
      ctx.strokeStyle = '#3a3f4c'; ctx.lineWidth = 6; ctx.strokeRect(5, 5, 190, 320);
      ctx.fillStyle = '#e8edf2'; ctx.fillRect(38, 40, 26, 230); ctx.beginPath(); ctx.arc(51, 280, 24, 0, 7); ctx.fillStyle = '#2f6fc4'; ctx.fill();
      const h = Math.max(0, Math.min(1, (r + 25) / 35)) * 220; ctx.fillRect(43, 270 - h, 16, h + 5);
      ctx.fillStyle = '#2d3038'; for (let i = 0; i <= 5; i++) ctx.fillRect(68, 50 + i * 44, 14, 4);
      ctx.font = 'bold 60px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#2f6fc4'; ctx.fillText((r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r) + '°', 140, 190); t.needsUpdate = true; };
    return {g, draw}; })();
  // холодильная машина в третьем зале: корпус, решётка, вентилятор; труба холода под потолком
  box(3.0, 2.6, 1.4, 'steel', 50.8, FY + 1.3, -1.75, {r: 0.06, cast: false});
  box(3.1, 0.15, 1.5, 'concD', 50.8, FY + 2.65, -1.75, {r: 0.03, cast: false});
  cyl(1.0, 1.0, 0.12, 'fanC', 50.8, 10.9, -1.0, {rot: [Math.PI / 2, 0, 0], seg: 20, cast: false});
  const fan = new THREE.Group(); fan.position.set(50.8, 10.9, -0.9); scene.add(fan);
  for (let i = 0; i < 5; i++) { const pv = new THREE.Group(); pv.rotation.z = i * Math.PI * 2 / 5; fan.add(pv); const bl = box(0.28, 0.85, 0.04, 'steel', 0, 0.45, 0, {parent: pv, r: 0.02, cast: false}); bl.rotation.y = 0.35; }
  cyl(0.16, 0.16, 0.1, 'dark', 50.8, 10.9, -0.86, {rot: [Math.PI / 2, 0, 0], seg: 10, cast: false});
  for (let i = -3; i <= 3; i++) box(0.04, 2.0, 0.03, 'dark', 50.8 + i * 0.28, 10.9, -0.8, {cast: false, r: 0.005});
  K.pipe([[50.2, FY + 2.7, -1.6], [50.2, HCE - 0.45, -1.6], [33, HCE - 0.45, -1.6]], 0.16, 'pipeC', {bend: 0.5, cast: false});
  // ── тележка с ящиками
  const cart = new THREE.Group(); scene.add(cart);
  box(2.0, 0.14, 1.1, 'cartC', 0, 0.42, 0, {parent: cart, r: 0.03}); for (const [x, z] of [[-0.75, -0.45], [0.75, -0.45], [-0.75, 0.45], [0.75, 0.45]]) cyl(0.17, 0.17, 0.1, 'wheel', x, 0.18, z, {parent: cart, rot: [Math.PI / 2, 0, 0], seg: 12});
  box(0.08, 1.0, 1.0, 'cartC', -1.0, 0.95, 0, {parent: cart, r: 0.02}); box(0.06, 0.06, 1.1, 'steel', -1.08, 1.45, 0, {parent: cart, r: 0.02});
  const cartB = []; { const cg = K.rbox(0.8, 0.52, 0.45, 0.03); let n = 0; for (let l = 0; l < 2; l++) for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) cartB.push(add(cg, boxRoles[(n++ * 3) % boxRoles.length], -0.42 + i * 0.86, 0.76 + l * 0.54, -0.25 + k * 0.5, {parent: cart})); }
  // лупа: пакет из фольги с семенами
  const lensTex = canvasTex(512, 512, (g, w, h) => { const grd = g.createLinearGradient(0, 0, w, h); grd.addColorStop(0, '#d8dde3'); grd.addColorStop(0.5, '#f4f6f8'); grd.addColorStop(1, '#b9c0c8'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f7f2e6'; g.fillRect(70, 80, 372, 300); g.strokeStyle = '#9aa3ad'; g.lineWidth = 6; g.strokeRect(70, 80, 372, 300);
    const r = rnd(4); for (let i = 0; i < 70; i++) { const cx = 100 + r() * 312, cy = 110 + r() * 240; g.save(); g.translate(cx, cy); g.rotate(r() * 3);
      g.fillStyle = ['#d9a85a', '#c99247', '#e3bb72', '#f1ead8', '#8a4a3a'][i % 5]; g.beginPath(); g.ellipse(0, 0, 15, 8, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(90,60,30,0.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-11, 0); g.lineTo(11, 0); g.stroke(); g.restore(); }
    g.font = 'bold 36px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#2d3038'; g.fillText('около 500 семян', w / 2, 428); }).t;
  const lensG = new THREE.Group(); lensG.position.set(44.2, 12.35, -0.5); scene.add(lensG);
  { const f = new THREE.Mesh(new THREE.CircleGeometry(1.15, 48), new THREE.MeshBasicMaterial({map: lensTex})); f.renderOrder = 12; lensG.add(f);
    const rg = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.28, 48), new THREE.MeshBasicMaterial({color: '#3a3f4c'})); rg.position.z = 0.01; rg.renderOrder = 13; lensG.add(rg); }
  // ── вечная мерзлота: голубая полупрозрачная полоса на срезе вокруг тоннеля и залов
  // текстура: мягкое пятно с инеевыми кристаллами, UV по координатам среза
  const PX0 = 8, PX1 = 61.5, PY0 = FY - 3.5, PY1 = HCE + 4.5;
  const permTex = canvasTex(512, 256, (g, w, h) => { const rg = g.createLinearGradient(0, 0, w * 0.3, 0); rg.addColorStop(0, 'rgba(140,205,245,0)'); rg.addColorStop(1, 'rgba(140,205,245,0.8)'); g.fillStyle = rg; g.fillRect(0, 0, w, h);
    const r = rnd(31); g.strokeStyle = 'rgba(240,250,255,0.9)'; g.lineWidth = 2; for (let i = 0; i < 90; i++) { const x = w * (0.2 + r() * 0.78), y = h * (0.04 + r() * 0.92), s = 3 + r() * 4;
      for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3 + r() * 0.3; g.beginPath(); g.moveTo(x - Math.cos(a) * s, y - Math.sin(a) * s); g.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); g.stroke(); } } }).t;
  const permM = new THREE.MeshBasicMaterial({map: permTex, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2});
  { const n0 = scene.children.length; cutFace(K, ['perm'], (k, x) => (k === 0 ? HCE + 4.5 : FY - 3.5), 8, 61.5, HOLES, 0.08, 0.5);
    for (let i = n0; i < scene.children.length; i++) { const m = scene.children[i]; const pa = m.geometry.attributes.position, uv = [];
      for (let j = 0; j < pa.count; j++) uv.push((pa.getX(j) - PX0) / (PX1 - PX0), (pa.getY(j) - PY0) / (PY1 - PY0));
      m.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); m.material = permM; m.renderOrder = 6; } }
  // ── ели внизу у города, облака
  { const r = rnd(9); for (let i = 0, n = 0; i < 200 && n < 0; i++) { const x = lerp(-60, -40, r()), z = lerp(-40, -10, r()); fir(x, S(x, z), z, 1.4, true); n++; } }
  const clouds = [cloud(sky, -40, 58, -170, 7, 51), cloud(sky, 30, 64, -190, 8, 52), cloud(sky, 90, 56, -160, 6, 53)];

  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.4 + 0.1 * i); });
    const pw = cl(q.pw ?? 1);
    townWin.emissiveIntensity = 1.6 * pw; lampM.emissiveIntensity = 2.2 * pw; artM.emissiveIntensity = 0.1 + 0.8 * pw;
    const lt = cl(q.lit ?? 1); lamps.forEach((m, i) => { m.material.emissiveIntensity = 1.6 * pw * sm(lt * (lamps.length + 2) - i); });
    // двери раздвигаются
    const dr = sm(q.door ?? 0); doorL.position.z = -0.65 - dr * 1.25; doorR.position.z = 0.65 + dr * 1.25;
    // тележка: снаружи по террасе, внутри по полу
    const cx = q.cartX ?? -16; cart.position.set(cx, cx < PX ? S(cx, ZC) + 0.02 : FY + 0.02, ZC);
    const ld = cl(q.load ?? 1); cartB.forEach((m, i) => { m.visible = ld * cartB.length > i + 0.02; });
    // ящики второго зала
    const fl = cl(q.fill ?? 1), tk = cl(q.take ?? 0);
    boxes.forEach((b, i) => { const v = sm((fl * (boxes.length + 6) - i) / 6); const gone = b.syr ? sm(tk * 1.2) : 0; const s = v * (1 - gone);
      b.m.visible = s > 0.02; b.m.scale.setScalar(Math.max(0.01, 0.6 + 0.4 * s)); b.m.position.set(b.x, b.y, b.z + (1 - s) * 0.9); });
    const ln = sm(q.lens ?? 0); lensG.visible = ln > 0.02; lensG.scale.setScalar(Math.max(0.01, ln));
    thermo.draw(q.tIn ?? -18);
    // вентилятор: крутится, после fs плавно встаёт
    const ts = q.fs ?? 1e9; fan.rotation.z = -(t < ts ? 9 * t : 9 * ts + 6 * (1 - Math.exp(-(t - ts) * 1.5)));
    permM.opacity = 0.72 * sm(q.perm ?? 0);
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
