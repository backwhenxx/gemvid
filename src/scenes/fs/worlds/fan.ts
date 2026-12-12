// @ts-nocheck
// Мир «Фановая труба» (13.12, «Разберём!»): зимнее утро, панельная пятиэтажка. 1 ед. = 1 м.
// Фасад z=0; в середине (x −2..2) — колонна санузлов-«аквариум»: кусок фасада (frontG) уезжает, видны 5 ванных одна над другой.
// Стояк (STX, STZ) идёт от подвала через все этажи и выходит на крышу (y 16.3 → 17.5), из него идёт пар.
// У каждой ванной: раковина с сифоном-коленом (вода в колене), унитаз с бачком, зеркало, полотенце, плафон.
// q: t, cut (фасад уезжает 0..1), seal (вода в сифоне 2-го этажа 0..1), gas (газ в стояке 0..1), smell (газ прошёл в комнату 0..1),
//    flush (порция воды падает по стояку с 3-го этажа 0..1), air (стрелки воздуха 0..1), roofAir (воздух входит в трубу на крыше 0..1),
//    vent (труба на крыше 1 — есть, 0 — нет), steam (пар 0..1), bub (пузыри в сифоне 0..1), pour (стакан воды 0..1)
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 0.3;
const cl = (v) => Math.min(1, Math.max(0, v));
const DS = THREE.DoubleSide;
const Y0 = (k) => 1 + 3 * k;        // верх плиты пола k-го этажа (0 — первый)
const STX = 1.4, STZ = -2.2, SR = 0.11; // стояк
const BX = -0.9, TZ = -2.05, PR = 0.055; // раковина и сифон
const ME = 1; // «наш» этаж (второй)

export function S(x, z) {
  const near = Math.max(Math.abs(x) - 40, -z - 45, z - 40, 0);
  return sm(near / 60) * (1.5 * vnoise(x * 0.02, 1, z * 0.02) + 0.8 * vnoise(x * 0.06, 2, z * 0.06)) + sm((-z - 200) / 120) * 14 * (0.5 + 0.5 * Math.sin(x * 0.012 + 1));
}
const y1 = Y0(ME);
export const T = {
  vent: [STX, 17.3, STZ], steam: [STX + 0.4, 18.6, STZ], roof: [-6, 16.6, -4], stack: [STX, y1 + 1.6, STZ + 0.1], trap: [BX + 0.13, y1 + 0.33, TZ],
  basin: [BX, y1 + 0.86, TZ], toilet: [0.45, Y0(2) + 0.5, -1.9], stack3: [STX, Y0(2) + 1.4, STZ + 0.1], house: [-8, 9, 0.3], col: [0, 9, 0.2],
  arm: [0.5, y1 + 0.52, TZ], room: [BX, y1 + 1.5, TZ + 0.2], slug: [STX, y1 + 1.2, STZ + 0.1],
};
export const CAMS = {
  roofW: {pos: [11, 22.5, 15], look: [STX, 16.8, STZ], fov: 42},
  roof: {pos: [4.6, 18.6, 5.2], look: [STX, 17.2, STZ], fov: 42},
  wide: {pos: [9, 9, 36], look: [0, 8.5, -3], fov: 42},
  col: {pos: [0.4, 8.5, 21], look: [0.2, 8.3, -2], fov: 42},
  me: {pos: [0.3, 5.7, 5.6], look: [0.15, 4.95, -2], fov: 40},
  trap: {pos: [-0.35, 5.05, 1.1], look: [-0.55, 4.5, -2.05], fov: 40},
  stack2: {pos: [0.6, 7.2, 11.5], look: [0.5, 6.6, -2], fov: 40},
  roofIn: {pos: [4.2, 19.3, 4.6], look: [STX, 17.0, STZ], fov: 42},
  roofHi: {pos: [-7, 25, 17], look: [0, 16.2, -5], fov: 42},
  midEnd: {pos: [0.789, 8.0, 11.99], look: [0.3, 7.5, -2], fov: 42},
  meC: {pos: [0.0, 5.5, 4.4], look: [-0.2, 4.95, -2], fov: 40},
  cover: {pos: [6, 12, 22], look: [0.3, 8.4, -2], fov: 42},
};
export const ORBITS = {
  hook: {c: [STX, 17.2, STZ], r: [16, 7.5], h: [7, 2.2], a: [-95, 30], fov: 42},
  mid: {c: [0.3, 7.5, -2], r: [26, 14], h: [5, 0.5], a: [-55, 2], fov: 42},
  fin: {c: [STX, 17.2, STZ], r: [8, 16], h: [2.4, 7], a: [40, -90], fov: 42},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 120; scene.fog.far = 520; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -45; c.right = 45; c.top = 45; c.bottom = -45; c.far = 160; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, {panel: '#e9dcc6', panelD: '#d2c2a8', band: '#c4805e', plinth: '#8f8a86', slab: '#a39d94', roofTop: '#7d7a78', tileA: '#d2ebf3', tileB: '#dcf0dc',
    tileC: '#f4e8cc', tileD: '#e2e4f6', tileE: '#f2dfd2', floorT: '#8f8b86', porc: '#f7f7f4', mirror: '#bcd6e6', towelA: '#d9503e', towelB: '#3e7fc0', towelC: '#e0a33a',
    iron: '#4a4f5a', pipeG: '#8f969e', pipeIn: '#5d636b', gas: '#9db45e', air: '#7cc4ee', bubble: '#ffffff', snowB: '#eef2f8', bark: '#efe9df'});
  const {add, box, cyl, blob, cloud, M} = K;

  // ── земля: снег, расчищенный двор
  { const X0 = -320, X1 = 320, Z0 = 160, Z1 = -340, st = 5, nx = (X1 - X0) / st, nz = (Z0 - Z1) / st, P = [], C = [], I = [], c = new THREE.Color();
    const cA = new THREE.Color('#f3f6fb'), cB = new THREE.Color('#e2e9f3'), cC = new THREE.Color('#d6dfec');
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { let x = X0 + i * st, z = Z0 - j * st; const far = Math.abs(x) > 45 || z < -50 || z > 45;
      if (far && i > 0 && j > 0 && i < nx && j < nz) { x += (hash3(i, j, 1) - 0.5) * 2; z += (hash3(i, j, 2) - 0.5) * 2; }
      P.push(x, S(x, z) + (far ? (hash3(i, j, 3) - 0.5) * 0.2 : 0), z);
      c.copy(cA).lerp(cB, vnoise(x * 0.03, 0, z * 0.03)).lerp(cC, hash3(i, j, 4) * 0.35); C.push(c.r, c.g, c.b); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, cc = a + nx + 1, d = cc + 1; I.push(a, cc, b, b, cc, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: DS})); m.receiveShadow = true; scene.add(m); }
  box(44, 0.12, 9, 'asphalt', 0, 0.04, 10, {r: 0.04, cast: false});
  box(34, 0.12, 2.2, 'gravel', 0, 0.05, 1.6, {r: 0.04, cast: false});
  // сугробы вдоль дороги
  { const r = rnd(3); for (let i = 0; i < 18; i++) { const x = -21 + i * 2.5 + r(); add(blob(1.1 + r() * 0.5, 40 + i, 0.25, 1.5, 1.4, 0.45, 1), 'snowB', x, 0.1, 15.2 + r() * 0.6, {cast: false}); } }
  for (const [z0, z1, role, amp, base] of [[-220, -280, 'hillMid', 18, 4], [-270, -335, 'hillFar', 34, 10]]) {
    const nx = 70, nz = 8, P = [], I = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(-320, 320, i / nx), z = lerp(z0, z1, j / nz);
      P.push(x, base + amp * sm(j / nz * 1.6) * (0.55 + 0.45 * Math.sin(x * 0.013 + z0)) + 3 * vnoise(x * 0.03, j, 1) + (hash3(i, j, 9) - 0.5) * 2, z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    add(g, role, 0, 0, 0, {cast: false, recv: false, mat: {side: DS}, material: new THREE.MeshStandardMaterial({color: role === 'hillMid' ? '#c8d4e2' : '#b9c4d6', flatShading: true, roughness: 1, side: DS})});
  }

  // ── панельный дом-сосед (для фона)
  const block = (x, z, w, d, fl, ry, col) => { const g = new THREE.Group(); g.position.set(x, S(x, z) - 0.3, z); g.rotation.y = ry; scene.add(g); const H = 0.9 + fl * 3;
    box(w, H, d, col, 0, H / 2, 0, {parent: g, r: 0.1}); box(w + 0.4, 0.5, d + 0.4, 'roofTop', 0, H + 0.2, 0, {parent: g, r: 0.08}); box(w - 0.2, 0.12, d - 0.2, 'snow', 0, H + 0.52, 0, {parent: g, r: 0.04, cast: false});
    for (let f = 0; f < fl; f++) for (let i = 0; i < Math.floor(w / 3.2); i++) { const wx = -w / 2 + 1.8 + i * 3.2; const lit = hash3(x + i, f, z) > 0.45;
      box(1.4, 1.5, 0.12, lit ? 'glass' : 'glassDark', wx, 2.4 + f * 3, d / 2 + 0.06, {parent: g, cast: false, mat: lit ? {emissive: 1, win: 1, ei: 0.8} : {}, r: 0.02}); }
    return g; };
  block(-44, -16, 30, 11, 5, 0.5, 'panelD'); block(42, -24, 34, 11, 9, -0.45, 'panel'); block(-10, -95, 48, 12, 12, 0.05, 'panelD'); block(60, -110, 26, 12, 16, -0.2, 'panel'); block(-75, -120, 30, 12, 9, 0.4, 'panel');

  // ── наш дом: X −15..15, Z −11..0, крыша 16
  box(30.4, 1.2, 11.4, 'plinth', 0, 0.3, -5.5, {r: 0.05});
  box(30, 15.1, 8.2, 'panel', 0, 0.9 + 15.1 / 2, -6.9, {r: 0.02});
  for (const s of [-1, 1]) box(13, 15.1, 2.5, 'panel', s * 8.5, 0.9 + 15.1 / 2, -1.65, {r: 0.02});
  box(4, 0.3, 2.5, 'plinth', 0, 0.75, -1.65, {r: 0.02});
  box(30.4, 0.3, 11.4, 'roofTop', 0, 16.15, -5.5, {r: 0.04});
  box(29.6, 0.14, 10.6, 'snow', 0, 16.39, -5.5, {r: 0.05, cast: false});
  for (const [w, d, x, z] of [[30.4, 0.3, 0, 0.05], [30.4, 0.3, 0, -11.05], [0.3, 11.4, -15.05, -5.5], [0.3, 11.4, 15.05, -5.5]]) box(w, 0.7, d, 'roofTop', x, 16.65, z, {r: 0.04});
  // фасад: левая/правая части статичны, колонна — во frontG
  for (const s of [-1, 1]) box(13, 15.1, 0.4, 'panel', s * 8.5, 0.9 + 15.1 / 2, -0.2, {r: 0.02});
  const frontG = new THREE.Group(); scene.add(frontG);
  box(4, 15.1, 0.4, 'band', 0, 0.9 + 15.1 / 2, -0.2, {parent: frontG, r: 0.02});
  for (let k = 0; k < 5; k++) box(0.7, 0.9, 0.1, 'glassDark', 0, Y0(k) + 1.9, 0.05, {parent: frontG, cast: false, r: 0.02});
  // окна, балконы, подъезды
  for (let k = 0; k < 5; k++) for (const x of [-12.5, -9.5, -6.5, -3.5, 3.5, 6.5, 9.5, 12.5]) {
    box(1.62, 1.72, 0.12, 'white', x, Y0(k) + 1.45, 0.06, {cast: false, r: 0.02});
    const lit = hash3(x, k, 7) > 0.4; box(1.4, 1.5, 0.1, lit ? 'glass' : 'glassDark', x, Y0(k) + 1.45, 0.1, {cast: false, mat: lit ? {emissive: 1, win: 1, ei: 0.9} : {}, r: 0.01});
    box(1.8, 0.1, 0.32, 'white', x, Y0(k) + 0.55, 0.2, {cast: false, r: 0.02});
    if (k > 0 && (x === -9.5 || x === 9.5 || x === 3.5 && k % 2)) { box(2.6, 0.16, 1.2, 'slab', x, Y0(k) + 0.1, 0.62, {r: 0.03}); box(2.6, 1.0, 0.08, 'band', x, Y0(k) + 0.68, 1.2, {r: 0.02}); box(2.4, 0.08, 1.0, 'snow', x, Y0(k) + 0.24, 0.62, {r: 0.02, cast: false}); }
  }
  for (const x of [-8, 8]) { box(1.4, 2.2, 0.12, 'door', x, 2.0, 0.08, {r: 0.03}); box(2.4, 0.18, 1.6, 'slab', x, 3.3, 0.8, {r: 0.03}); box(2.2, 0.1, 1.4, 'snow', x, 3.44, 0.8, {r: 0.02, cast: false});
    box(2.4, 0.3, 1.8, 'concrete', x, 0.75, 0.9, {r: 0.03}); box(0.3, 0.16, 0.4, 'lamp', x, 3.1, 0.32, {cast: false, mat: {emissive: 1, ei: 1}}); }
  // крыша: машинное отделение, антенна, другие вентиляции
  box(3.2, 2.6, 3.2, 'panelD', -8, 17.6, -6, {r: 0.05}); box(3.4, 0.14, 3.4, 'snow', -8, 18.98, -6, {r: 0.04, cast: false}); box(0.9, 1.8, 0.1, 'door', -8, 17.2, -4.37, {r: 0.02});
  K.tube([[9, 16.4, -7], [9, 19.5, -7]], 0.05, 'iron', {n: 4}); box(2, 0.06, 0.06, 'iron', 9, 19.1, -7, {r: 0.01}); box(1.4, 0.06, 0.06, 'iron', 9, 18.6, -7, {r: 0.01});
  for (const x of [-10.6, 10.4]) { cyl(0.13, 0.13, 1.2, 'pipeG', x, 16.9, -2.2, {seg: 12}); cyl(0.2, 0.2, 0.1, 'pipeG', x, 16.5, -2.2, {seg: 12}); }

  // ── колонна санузлов
  const pipeGlass = new THREE.MeshStandardMaterial({color: '#dfe7ee', transparent: true, opacity: 0.28, depthWrite: false, roughness: 0.3, side: DS});
  const waterM = new THREE.MeshStandardMaterial({color: '#3f9ae0', roughness: 0.25, emissive: new THREE.Color('#1d5f9a'), emissiveIntensity: 0.25});
  const tiles = ['tileA', 'tileB', 'tileC', 'tileD', 'tileE'], towels = ['towelA', 'towelB', 'towelC', 'towelB', 'towelA'];
  const trapPts = (y0) => [[BX, y0 + 0.72, TZ], [BX, y0 + 0.3, TZ], [BX + 0.26, y0 + 0.3, TZ], [BX + 0.26, y0 + 0.52, TZ], [STX - SR + 0.01, y0 + 0.52, TZ]];
  const waterGeo = (y0, L) => { const yW = lerp(y0 + 0.32, y0 + 0.47, L); const c = K.pipeCurve([[BX, yW, TZ], [BX, y0 + 0.3, TZ], [BX + 0.26, y0 + 0.3, TZ], [BX + 0.26, yW, TZ]], 0.13);
    return new THREE.TubeGeometry(c, 40, PR * 0.78, 8); };
  const trapWater = [];
  for (let k = 0; k < 5; k++) { const y0 = Y0(k);
    box(4.4, 2.7, 0.5, tiles[k], 0, y0 + 1.35, -2.75, {r: 0.01});
    for (const s of [-1, 1]) box(0.3, 2.7, 2.1, tiles[k], s * 1.95, y0 + 1.35, -1.5, {r: 0.01});
    box(4, 0.3, 2.6, 'slab', 0, y0 - 0.15, -1.6, {r: 0.01});
    box(3.6, 0.06, 2.0, 'floorT', 0, y0 + 0.03, -1.5, {r: 0.01, cast: false});
    // раковина
    cyl(0.32, 0.2, 0.2, 'porc', BX, y0 + 0.82, TZ, {seg: 18, mat: {smooth: true}}).scale.z = 0.8;
    cyl(0.27, 0.27, 0.02, 'pipeIn', BX, y0 + 0.925, TZ, {seg: 18, cast: false}).scale.z = 0.8;
    cyl(0.03, 0.03, 0.2, 'metal', BX, y0 + 1.0, TZ - 0.32, {seg: 8, mat: {smooth: true}}); box(0.04, 0.04, 0.16, 'metal', BX, y0 + 1.09, TZ - 0.25, {r: 0.01});
    box(0.62, 0.78, 0.08, 'mirror', BX, y0 + 1.6, -2.44, {r: 0.02, mat: {smooth: true}});
    box(0.06, 0.55, 0.36, towels[k], -1.72, y0 + 1.3, -1.4, {r: 0.02}); cyl(0.015, 0.015, 0.4, 'metal', -1.76, y0 + 1.58, -1.4, {seg: 6, rot: [Math.PI / 2, 0, 0]});
    { const pl = new THREE.PointLight('#fff1dc', 3, 5, 1.5); pl.position.set(0, y0 + 2.3, -1.1); scene.add(pl); }
    cyl(0.18, 0.18, 0.05, 'lamp', 0, y0 + 2.645, -1.4, {seg: 14, cast: false, mat: {emissive: 1, ei: 0.8}});
    cyl(0.05, 0.05, 0.14, 'jarA', BX - 0.2, y0 + 0.99, TZ - 0.12, {seg: 8}); cyl(0.04, 0.04, 0.18, 'jarB', BX + 0.22, y0 + 1.01, TZ - 0.1, {seg: 8});
    // сифон: прозрачная труба + вода
    const pc = K.pipeCurve(trapPts(y0), 0.13); const tm = new THREE.Mesh(new THREE.TubeGeometry(pc, 90, PR, 10), pipeGlass); tm.renderOrder = 6; scene.add(tm);
    const w = new THREE.Mesh(waterGeo(y0, 1), waterM); scene.add(w); trapWater.push(w);
    // унитаз с бачком
    const tx = 0.45, tz = -1.9;
    cyl(0.15, 0.19, 0.36, 'porc', tx, y0 + 0.18, tz, {seg: 16, mat: {smooth: true}});
    const bowl = cyl(0.23, 0.16, 0.2, 'porc', tx, y0 + 0.44, tz + 0.04, {seg: 18, mat: {smooth: true}}); bowl.scale.z = 1.3;
    const seat = cyl(0.235, 0.235, 0.03, 'porc', tx, y0 + 0.555, tz + 0.04, {seg: 18, mat: {smooth: true}}); seat.scale.z = 1.3;
    box(0.46, 0.4, 0.18, 'porc', tx, y0 + 0.78, -2.36, {r: 0.04, mat: {smooth: true}}); cyl(0.04, 0.04, 0.02, 'metal', tx, y0 + 0.99, -2.36, {seg: 10});
    K.pipe([[tx, y0 + 0.16, -2.15], [tx, y0 + 0.16, -2.32], [STX - SR + 0.01, y0 + 0.16, -2.32]], 0.06, 'pipeG', {bend: 0.06});
    cyl(SR + 0.035, SR + 0.035, 0.08, 'iron', STX, y0 + 2.3, STZ, {seg: 14});
  }
  box(4, 0.3, 2.6, 'slab', 0, 15.85, -1.6, {r: 0.01});
  // стояк: задняя половина непрозрачная (видно нутро), передняя — стекло
  const stH = 16.3 + 0.6;
  cyl(SR, SR, stH, 'pipeIn', STX, -0.6 + stH / 2, STZ, {seg: 16, open: true, ts: Math.PI / 2, tl: Math.PI, mat: {side: DS}, cast: false});
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(SR, SR, stH, 16, 1, true, -Math.PI / 2, Math.PI), pipeGlass); m.position.set(STX, -0.6 + stH / 2, STZ); m.renderOrder = 6; scene.add(m); }
  // над крышей
  const ventG = new THREE.Group(); ventG.position.set(STX, 16.46, STZ); scene.add(ventG);
  cyl(0.24, 0.24, 0.1, 'pipeG', 0, 0, 0, {parent: ventG, seg: 16});
  const ventPipe = cyl(0.135, 0.135, 1.2, 'pipeG', 0, 0.6, 0, {parent: ventG, seg: 16, mat: {smooth: true}});
  const ventRim = cyl(0.15, 0.15, 0.06, 'iron', 0, 1.2, 0, {parent: ventG, seg: 16});
  const ventHole = cyl(0.115, 0.115, 0.02, 'dark', 0, 1.235, 0, {parent: ventG, seg: 16, cast: false});
  const steamM = new THREE.MeshStandardMaterial({color: '#ffffff', transparent: true, opacity: 0.3, depthWrite: false, flatShading: true, roughness: 1, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.2});
  const NST = 16, steamW = []; for (let i = 0; i < NST; i++) { const m = new THREE.Mesh(blob(0.22, 820 + i, 0.25, 1.5), steamM); m.renderOrder = 8; scene.add(m); steamW.push(m); }
  const steamF = (t, on) => steamW.forEach((m, i) => { const u = ((t * 0.28 + i / NST) % 1 + 1) % 1, a = hash3(i, 4, 1) * 6.28;
    m.position.set(STX + u * u * 1.6 + 0.15 * Math.sin(a + t * 0.8), 17.7 + u * 3.0, STZ + 0.2 * Math.cos(a));
    const s = Math.max(0.01, sm(on * 1.5) * (0.6 + u * 2.6) * Math.min(1, Math.sin(Math.PI * u) * 1.6)); m.scale.setScalar(s); m.rotation.set(u * 2 + i, i, u); m.visible = on > 0.02 && s > 0.03; });

  // порция воды в стояке
  const slug = new THREE.Mesh(new THREE.CylinderGeometry(SR * 0.85, SR * 0.85, 0.9, 12), waterM); scene.add(slug);
  // стрелки
  const arrowGeo = (len, w) => { const s = new THREE.Shape(), hw = w / 2, hl = w * 1.1; s.moveTo(0, -hw * 0.45); s.lineTo(len - hl, -hw * 0.45); s.lineTo(len - hl, -hw); s.lineTo(len, 0); s.lineTo(len - hl, hw); s.lineTo(len - hl, hw * 0.45); s.lineTo(0, hw * 0.45); s.closePath(); return new THREE.ShapeGeometry(s); };
  const airM = new THREE.MeshBasicMaterial({color: '#7cc4ee', side: DS, transparent: true, opacity: 0.95, depthWrite: false});
  const stArrows = []; for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(arrowGeo(0.6, 0.26), airM); m.rotation.z = -Math.PI / 2; m.renderOrder = 9; scene.add(m); stArrows.push(m); }
  const rfArrows = []; for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(arrowGeo(0.7, 0.32), airM); m.rotation.z = -Math.PI / 2; m.renderOrder = 9; scene.add(m); rfArrows.push(m); }
  // газ из канализации
  const gasM = new THREE.MeshStandardMaterial({color: '#9db45e', transparent: true, opacity: 0.42, depthWrite: false, flatShading: true, roughness: 1, emissive: new THREE.Color('#6f8a2e'), emissiveIntensity: 0.25});
  const NG = 14, gas = []; for (let i = 0; i < NG; i++) { const m = new THREE.Mesh(blob(0.07, 900 + i, 0.25, 1.5), gasM); m.renderOrder = 8; scene.add(m); gas.push(m); }
  const NS = 10, smellW = []; for (let i = 0; i < NS; i++) { const m = new THREE.Mesh(blob(0.11, 950 + i, 0.25, 1.5), gasM); m.renderOrder = 8; scene.add(m); smellW.push(m); }
  const bubM = new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.2, transparent: true, opacity: 0.85});
  const bubs = []; for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), bubM); m.renderOrder = 7; scene.add(m); bubs.push(m); }
  // стакан воды
  const glassG = new THREE.Group(); scene.add(glassG);
  { const g = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.16, 14, 1, true), pipeGlass); g.position.y = -0.08; g.renderOrder = 7; glassG.add(g);
    const wv = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.047, 0.11, 14), waterM); wv.position.y = -0.1; glassG.add(wv); }
  const stream = cyl(0.02, 0.02, 1, 'water', BX + 0.04, 0, TZ, {seg: 8, cast: false, mat: {water: true, opacity: 0.85, smooth: true}}); stream.renderOrder = 7;

  // ── двор: машины под снегом, ели, берёзы, фонари, скамейка
  const car = (x, z, ry, col) => { const g = new THREE.Group(); g.position.set(x, 0.1, z); g.rotation.y = ry; scene.add(g);
    box(4.2, 0.8, 1.8, col, 0, 0.75, 0, {parent: g, r: 0.25}); box(2.3, 0.65, 1.6, col, -0.2, 1.4, 0, {parent: g, r: 0.22}); box(2.2, 0.5, 1.62, 'glassDark', -0.2, 1.42, 0, {parent: g, r: 0.18});
    box(2.2, 0.16, 1.5, 'snow', -0.2, 1.8, 0, {parent: g, r: 0.08, cast: false}); box(1.1, 0.1, 1.5, 'snow', 1.5, 1.2, 0, {parent: g, r: 0.05, cast: false});
    for (const [a, b] of [[-1.3, 0.85], [1.3, 0.85], [-1.3, -0.85], [1.3, -0.85]]) cyl(0.36, 0.36, 0.26, 'tyre', a, 0.36, b, {parent: g, seg: 12, rot: [Math.PI / 2, 0, 0]}); };
  car(-11, 9, 0.05, 'carBody'); car(-5, 9.2, -0.03, 'red'); car(12, 9.4, 0.04, 'dark'); car(18, 11, 0.02, 'carBody');
  for (const [x, z, s] of [[-19, 3.5, 2.2], [19.5, 4, 2.6], [-24, -6, 3], [24, -8, 2.8], [-30, 20, 3], [32, 22, 3.4], [-35, -30, 3.5], [28, -40, 3.5]]) K.fir(x, S(x, z), z, s, true);
  const birch = (x, z, h, seed) => { const y = S(x, z); cyl(0.12, 0.18, h, 'bark', x, y + h / 2, z, {seg: 7}); const r = rnd(seed);
    for (let i = 0; i < 4; i++) { const a = r() * 6.28, y2 = y + h * (0.55 + 0.1 * i); K.tube([[x, y2, z], [x + Math.cos(a) * 1.6, y2 + 1.3, z + Math.sin(a) * 1.6]], 0.05, 'bark', {n: 4}); } };
  birch(-15, 4.5, 8, 5); birch(15.5, 5, 9, 6); birch(-28, 6, 9, 7);
  const lampPost = (x, z) => { cyl(0.07, 0.1, 5, 'iron', x, 2.5, z, {seg: 8}); box(1.0, 0.08, 0.08, 'iron', x + 0.45, 4.95, z, {r: 0.02}); box(0.45, 0.15, 0.26, 'lamp', x + 0.9, 4.85, z, {r: 0.04, cast: false, mat: {emissive: 1, ei: 1}}); };
  lampPost(-16, 5.6); lampPost(6, 5.6); lampPost(22, 5.6);
  box(2, 0.1, 0.5, 'wood', 3, 0.55, 4.5, {r: 0.02}); box(2, 0.5, 0.08, 'wood', 3, 0.85, 4.25, {r: 0.02}); box(1.9, 0.08, 0.45, 'snow', 3, 0.64, 4.5, {r: 0.02, cast: false});
  for (const x of [2.2, 3.8]) box(0.08, 0.5, 0.4, 'iron', x, 0.3, 4.5, {r: 0.01});
  const clouds = [cloud(sky, -150, 130, -300, 15, 61), cloud(sky, 80, 150, -320, 17, 62), cloud(sky, 220, 125, -280, 13, 63)];

  const gasPath = (broken) => { const y0 = Y0(ME); const P = [[STX, 1.0, STZ], [STX, y0 + 0.52, STZ], [BX + 0.32, y0 + 0.52, TZ]];
    if (broken) P.push([BX + 0.26, y0 + 0.36, TZ], [BX, y0 + 0.36, TZ], [BX, y0 + 0.9, TZ]);
    return P.map((p) => new THREE.Vector3(...p)); };
  const pathAt = (P, u) => { const L = []; let tot = 0; for (let i = 1; i < P.length; i++) { const d = P[i].distanceTo(P[i - 1]); L.push(d); tot += d; }
    let s = u * tot; for (let i = 1; i < P.length; i++) { if (s <= L[i - 1]) return P[i - 1].clone().lerp(P[i], s / L[i - 1]); s -= L[i - 1]; } return P[P.length - 1].clone(); };
  const GP0 = gasPath(false), GP1 = gasPath(true);
  let lastSeal = null;

  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.5 + 0.2 * i); });
    const cu = sm(q.cut ?? 0); frontG.visible = cu < 0.995; frontG.position.set(0, 18 * cu, 4 * cu);
    const se = cl(q.seal ?? 1); if (lastSeal === null || Math.abs(se - lastSeal) > 1e-5) { lastSeal = se; const w = trapWater[ME]; w.geometry.dispose(); w.geometry = waterGeo(Y0(ME), se); w.visible = se > 0.04; }
    const v = sm(q.vent ?? 1); ventG.scale.set(1, Math.max(0.02, v), 1); ventG.visible = v > 0.02;
    steamF(t, cl(q.steam ?? 1) * v);
    // порция воды
    const f = cl(q.flush ?? 0), ys = lerp(Y0(2) + 0.2, -0.4, f * f * 0.4 + f * 0.6); slug.visible = f > 0.01 && f < 0.99; slug.position.set(STX, ys, STZ);
    const ai = cl(q.air ?? 0); stArrows.forEach((m, i) => { const vis = ai > 0.02 && slug.visible; m.visible = vis; m.position.set(STX + 0.3, ys + 1.0 + i * 0.85, STZ + 0.15); m.scale.setScalar(Math.max(0.01, sm(ai * 2))); });
    const ra = cl(q.roofAir ?? 0); rfArrows.forEach((m, i) => { const u = ((t * 0.6 + i / 3) % 1 + 1) % 1; m.visible = ra > 0.02 && v > 0.9; m.position.set(STX, 19.2 - u * 1.3, STZ + 0.2); m.scale.setScalar(Math.max(0.01, sm(ra * 2) * Math.sin(Math.PI * u))); });
    // газ
    const g0 = cl(q.gas ?? 0), smv = cl(q.smell ?? 0), broken = smv > 0.02;
    gas.forEach((m, i) => { const u = ((t * 0.18 + i / NG) % 1 + 1) % 1; const P = broken ? GP1 : GP0; const p = pathAt(P, broken ? u : Math.min(u, 0.985)); m.position.copy(p); m.position.z += 0.02;
      const s = Math.max(0.01, sm(Math.max(g0, smv) * 2) * (0.7 + 0.5 * hash3(i, 1, 1)) * (broken ? 1 : 1 - 0.6 * sm((u - 0.85) / 0.15))); m.scale.setScalar(s); m.visible = s > 0.02 && cu > 0.95; m.rotation.set(u * 3 + i, i, u); });
    smellW.forEach((m, i) => { const u = ((t * 0.2 + i / NS) % 1 + 1) % 1; const a = i * 2.4; m.position.set(BX + 0.25 * Math.sin(a + u * 3), Y0(ME) + 0.95 + u * 1.3, TZ + 0.35 + 0.15 * Math.cos(a));
      const s = Math.max(0.01, sm(smv * 2) * (0.6 + u * 1.4) * Math.sin(Math.PI * u)); m.scale.setScalar(s); m.visible = s > 0.02 && cu > 0.95; });
    const bb = cl(q.bub ?? 0); bubs.forEach((m, i) => { const u = ((t * 0.9 + i / 8) % 1 + 1) % 1; const y0 = Y0(ME); m.position.set(BX + 0.26 + (i % 2 ? 0.015 : -0.015), lerp(y0 + 0.32, y0 + 0.5, u), TZ + 0.01); m.visible = bb > 0.05 && cu > 0.95; m.scale.setScalar(Math.max(0.01, sm(bb * 2))); });
    // стакан
    const pr = cl(q.pour ?? 0), pin = sm(pr / 0.2), pout = sm((pr - 0.85) / 0.15), tilt = sm((pr - 0.15) / 0.2) * (1 - sm((pr - 0.75) / 0.12));
    glassG.visible = pr > 0.001 && pr < 0.999; glassG.position.set(BX + 0.12, Y0(ME) + 1.3 + 1.2 * (1 - pin) + 1.2 * pout, TZ); glassG.rotation.z = lerp(0.1, 2.0, tilt);
    stream.visible = tilt > 0.9; const top = Y0(ME) + 1.24, bot = Y0(ME) + 0.8; stream.scale.y = top - bot; stream.position.y = (top + bot) / 2;
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
