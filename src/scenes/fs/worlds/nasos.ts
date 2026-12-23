// @ts-nocheck
// Мир «Насос» (24.12, «ШТА?!», Ф4 «выключи это»): небоскрёб 50 этажей в постоянном разрезе, Нью-Йорк. 1 ед. = 3 м, этаж FH = 1,2.
// Срез по плоскости z = ZF: перед ней земли нет, только лицо среза (до −70). Город и улица — за срезом.
// q: t, pump (1 — насос качает), wl (этаж, до которого есть вода в верхней зоне: 50..6), level (бак 0..1, до RES — пожарный запас),
//    fan (1 — градирня работает, 0 — встала), fang (угол вентилятора при остановке), heat (этажи греются), empty (этажи гаснут сверху вниз до 7-го),
//    blackout (город и башня без света), door (1 — насосная закрыта щитом), mark (линия 6-го этажа), tap (кран на 50-м), hyd (струя гидранта)
import * as THREE from 'three';
import {makeKit, hills, rnd, sm, lerp, vnoise} from '../kit';

export const NEAR = 1.2;
const N = 50, FH = 1.2, W = 9, ZF = 6, ZB = 1.4, H = N * FH, RES = 0.26;
const TKX = -4.2, TKY = H + 1.7, TKR = 2.5, TKH = 4.2, TKZ = 2.6; // бак
const CTX = 4.6, CTY = H + 0.4; // градирня
const PX = -4.4, BY = -3.0; // насосная: центр, пол
const liftY = (t, i) => 0.55 + (0.5 - 0.5 * Math.cos(t * 0.16 + (i ? 3.99 : 0.85))) * (H - 1.3);
export const T = {
  six: [6, 6 * FH + 0.1, ZF + 0.2], main: [-14, -2.2, ZF + 0.3], tank: [TKX, TKY + 2.6, TKZ + 0.6], res: [TKX + 0.6, TKY + 0.5, TKZ + 0.6], cool: [CTX, CTY + 2.2, 4.4],
  tap: [6.35, H - 0.52, 4.4], wc: [7.7, H - 0.75, 4.4], room: [PX, BY + 0.9, ZF], pump: [PX - 0.85, BY + 0.62, 4.9], spare: [PX + 0.75, BY + 0.62, 4.9], cab: [PX - 2.3, BY + 0.7, 4.4],
  top: [4, H - 8, ZF], hydr: [-13.4, 0.7, 3.4], bucket: [-12.6, 0.3, 4.2], lift: (t) => [-0.72, liftY(t, 0), 5.3], lowtap: [6.35, 4 * FH + 0.68, 4.4],
};
export const CAMS = {
  lifts: {pos: [7, 32, 30], look: [0, 30, 2], fov: 42}, lifts2: {pos: [3, 27, 27], look: [0, 26, 2], fov: 42},
  low: {pos: [-3, 7, 34], look: [-0.5, 5, 4], fov: 42},
  full: {pos: [14, 36, 104], look: [0, 31, 0], fov: 42}, full2: {pos: [-10, 35, 100], look: [0, 31, 0], fov: 42},
  tank: {pos: [-1, H + 5.5, 24], look: [-1.6, H + 2.6, 2], fov: 42}, cool: {pos: [7.5, H + 6, 26], look: [3.4, H + 2.8, 2], fov: 42},
  tankf: {pos: [-3, H + 4.4, 16], look: [TKX + 0.4, H + 2.7, 2], fov: 42},
  bath: {pos: [7.3, H - 0.62, 9.2], look: [7.6, H - 0.72, 3.8], fov: 40}, bath2: {pos: [7.6, H - 0.62, 8.5], look: [7.72, H - 0.72, 3.8], fov: 40},
  storm: {pos: [-34, 40, 122], look: [0, 30, -20], fov: 42}, storm2: {pos: [-20, 38, 112], look: [0, 31, -10], fov: 42},
  hyd: {pos: [-10.9, 1.9, 9.8], look: [-12.9, 0.55, 3.4], fov: 40}, hyd2: {pos: [-11.9, 1.5, 8.6], look: [-13.0, 0.55, 3.4], fov: 40},
  bathL: {pos: [7.4, 4 * FH + 0.58, 8.8], look: [7.6, 4 * FH + 0.48, 3.8], fov: 40},
  lowN: {pos: [1, 6, 30], look: [0, 4, 4], fov: 42},
  pump: {pos: [PX - 1.3, BY + 1.0, 11.0], look: [PX - 1.4, BY + 0.6, 4.5], fov: 42}, pump2: {pos: [PX + 0.4, BY + 1.0, 10.6], look: [PX - 0.05, BY + 0.6, 4.5], fov: 42},
};
export const ORBITS = {
  hook: {c: [0, 32, 0], r: [98, 108], h: [-12, 4], a: [-48, 6], fov: 42},
  mid: {c: [0, 32.5, 0], r: [112, 104], h: [-6, 6], a: [36, -22], fov: 42},
  fin: {c: [0, 32, 0], r: [108, 98], h: [4, -12], a: [30, -48], fov: 42},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 150; scene.fog.far = 560; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -80; c.right = 80; c.top = 90; c.bottom = -70; c.far = 500; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, {slab: '#d9d3c6', coreC: '#a9aeb6', steel: '#7d8792', pave: '#c8c2b6', roofT: '#8d8a86', taxi: '#f2c230', chrys: '#c9ccd0', storm: '#474d59',
    motor: '#2f74c0', motor2: '#3f9a5a', cast: '#4b5560', red: '#d8432f', yellow: '#f2c230', tile: '#cfe3e6', ceram: '#f7f6f2', chrome: '#c4ccd4', cooler: '#cdd3d6', louv: '#8b979f', bwall: '#b9b2a6', bwall2: '#cfc8bb',
    tankW: '#a8774f', hoop: '#5a4334', l1: '#a5907a', l2: '#8d7a69', l3: '#7b7480', l4: '#666a7c', shield: '#4a5160', wmain: '#4b94dc'});
  const {add, box, cyl, tree, cloud, smoke, M} = K;
  const Cc = (h) => new THREE.Color(h);

  // ── земля за срезом, слои на срезе
  { const g = new THREE.PlaneGeometry(800, 500); g.rotateX(-Math.PI / 2); g.translate(0, 0, ZF - 250); add(g, 'pave', 0, 0, 0, {cast: false}); }
  const face = (x0, x1, y0, y1, role) => { const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0); add(g, role, (x0 + x1) / 2, (y0 + y1) / 2, ZF, {cast: false}); };
  const BX0 = PX - 3.2, BX1 = PX + 3.2, BT = BY + 1.9; // вырез насосной
  const lay = [[0, -0.5, 'asphalt'], [-0.5, BT, 'l1'], [BY, -7, 'l2'], [-7, -16, 'l3'], [-16, -90, 'l4']];
  for (const [a, b, r] of lay) face(-400, 400, b, a, r);
  face(-400, BX0, BY, BT, 'l1'); face(BX1, 400, BY, BT, 'l1');
  { const r = rnd(3); for (let i = 0; i < 70; i++) { const x = -45 + r() * 90, y = -4 - r() * 22; box(0.5 + r() * 1.3, 0.35 + r() * 0.7, 0.3, y > -16 ? 'l4' : 'l3', x, y, ZF, {r: 0.15, cast: false, rot: [0, 0, r()]}); } }
  // городская труба в земле → к башне
  add(new THREE.CylinderGeometry(0.42, 0.42, 46, 12), 'wmain', BX0 - 23, -2.2, ZF + 0.05, {rot: [0, 0, Math.PI / 2], cast: false});
  for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(0.55, 0.55, 0.3, 12), 'steel', BX0 - 3 - i * 7, -2.2, ZF + 0.05, {rot: [0, 0, Math.PI / 2], cast: false});

  // ── насосная
  box(6.4, 1.9, 0.2, 'bwall2', PX, BY + 0.95, 2.4, {r: 0.01, cast: false}); box(6.4, 0.16, 3.7, 'bwall', PX, BY + 0.02, 4.1, {r: 0.01, cast: false});
  for (const s of [-1, 1]) box(0.16, 1.9, 3.7, 'bwall', PX + s * 3.14, BY + 0.95, 4.1, {r: 0.01, cast: false});
  box(6.4, 0.16, 3.7, 'bwall', PX, BT - 0.06, 4.1, {r: 0.01, cast: false});
  const lampOn = [];
  const mkPump = (x, role) => {
    box(0.86, 0.1, 0.8, 'cast', x, BY + 0.17, 4.6, {r: 0.02});
    cyl(0.3, 0.3, 0.26, 'cast', x, BY + 0.36, 4.6, {seg: 16}); cyl(0.17, 0.2, 0.16, 'steel', x, BY + 0.56, 4.6, {seg: 14});
    cyl(0.24, 0.24, 0.46, role, x, BY + 0.86, 4.6, {seg: 16}); cyl(0.26, 0.26, 0.05, 'cast', x, BY + 1.11, 4.6, {seg: 16}); cyl(0.2, 0.24, 0.07, role, x, BY + 1.17, 4.6, {seg: 16});
    for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i / 8) * Math.PI; box(0.025, 0.4, 0.05, role, x + Math.sin(a) * 0.255, BY + 0.86, 4.6 + Math.cos(a) * 0.255, {r: 0.005, cast: false, rot: [0, a, 0]}); }
    for (const s of [-1, 1]) { cyl(0.12, 0.12, 0.34, 'wmain', x + s * 0.42, BY + 0.36, 4.6, {rot: [0, 0, Math.PI / 2], seg: 12}); cyl(0.18, 0.18, 0.06, 'steel', x + s * 0.33, BY + 0.36, 4.6, {rot: [0, 0, Math.PI / 2], seg: 12}); }
    const m = new THREE.MeshBasicMaterial({color: '#5cff86'}); const l = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), m); l.position.set(x, BY + 0.98, 4.6 + 0.27); scene.add(l); lampOn.push(m);
  };
  mkPump(PX - 0.85, 'motor'); mkPump(PX + 0.75, 'motor2');
  // коллекторы: снизу подвод, сверху отвод
  cyl(0.12, 0.12, 3.6, 'wmain', PX - 1.35, BY + 0.36, 4.6, {rot: [0, 0, Math.PI / 2], seg: 12, cast: false});
  // шкаф-эталон с ручками рядом с насосами
  box(0.72, 1.24, 0.5, 'wood', PX - 2.3, BY + 0.72, 4.3, {r: 0.03}); box(0.02, 1.1, 0.02, 'woodDark', PX - 2.3, BY + 0.72, 4.56, {r: 0.004, cast: false}); for (const s of [-1, 1]) box(0.03, 0.14, 0.04, 'chrome', PX - 2.3 + s * 0.07, BY + 0.72, 4.57, {r: 0.01, cast: false});
  for (const x of [-2.2, 0, 1.6]) box(0.8, 0.05, 0.16, 'white', PX + x, BT - 0.2, 4.2, {r: 0.01, cast: false, mat: {emissive: 1, ei: 0.9}});
  const shield = new THREE.Group(); scene.add(shield);
  box(6.5, 2.0, 0.16, 'shield', PX, BY + 0.95, ZF + 0.16, {parent: shield, r: 0.02, cast: false}); for (let i = 0; i < 5; i++) box(6.5, 0.05, 0.08, 'steel', PX, BY + 0.2 + i * 0.38, ZF + 0.28, {parent: shield, r: 0.01, cast: false});

  // ── башня
  const facT = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#d5d2c8'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#7f9db5'; g.fillRect(6, 14, 52, 38); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })();
  const facM = new THREE.MeshStandardMaterial({color: '#ffffff', map: facT, roughness: 0.7, flatShading: true});
  { const g = new THREE.BoxGeometry(2 * W, H, ZB - 0.2 + 6); const uv = g.attributes.uv; for (let i = 0; i < 24; i++) { const f = Math.floor(i / 4); uv.setXY(i, uv.getX(i) * (f < 2 ? 4 : 9), uv.getY(i) * N); } const m = new THREE.Mesh(g, facM); m.position.set(0, H / 2, (ZB - 0.2 - 6) / 2); m.castShadow = true; m.receiveShadow = true; scene.add(m); }
  for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(ZF - ZB + 0.2, H); const uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * N); const m = new THREE.Mesh(g, facM); m.position.set(s * (W + 0.12), H / 2, (ZF + ZB - 0.2) / 2); m.rotation.y = s * Math.PI / 2; m.castShadow = true; scene.add(m); box(0.22, H, ZF - ZB, 'slab', s * W, H / 2, (ZF + ZB) / 2, {r: 0.02, cast: false}); }
  const D = new THREE.Object3D(), unit = new THREE.BoxGeometry(1, 1, 1);
  const inst = (mat, L, cast = false) => { const m = new THREE.InstancedMesh(unit, mat, L.length); L.forEach((b, i) => { D.position.set(b[0], b[1], b[2]); D.scale.set(b[3], b[4], b[5]); D.rotation.set(0, 0, 0); D.updateMatrix(); m.setMatrixAt(i, D.matrix); m.setColorAt(i, Cc(b[6] ?? '#ffffff')); }); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; };
  const slabs = [], parts = [], panels = [], wnd = [], furn = [], branch = [], panF = [], wndF = [], furnF = [];
  const r = rnd(11), tones = ['#f6dfb0', '#f3e6c8', '#ecd3a4', '#f7e9cf', '#e9d9bd'], ft = ['#5a86a8', '#b8604a', '#7a5a48', '#6f9a6a', '#d0a24c', '#8a7fa8', '#efe6d6'];
  for (let i = 0; i <= N; i++) slabs.push([0, i * FH - 0.07, (ZF + ZB) / 2, 2 * W, 0.16, ZF - ZB, i === N ? '#b5b0a6' : '#e2dccf']);
  const xs = [-W + 0.1, -6.5, -4.2, -1.6]; // границы комнат слева (справа — зеркально)
  for (let i = 0; i < N; i++) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    const a = xs[k], b = xs[k + 1], cx = s * (a + b) / 2, w = b - a, y = i * FH;
    const bath = s > 0 && k === 0 && (i === N - 1 || i === 4);
    panels.push([cx, y + 0.55, ZB + 0.12, w, 1.05, 0.1, bath ? '#bcd9dd' : tones[Math.floor(r() * 5)]]); panF.push(i);
    if (k < 2) parts.push([s * b, y + 0.55, (ZF + ZB) / 2 - 0.2, 0.1, 1.05, ZF - ZB - 0.5, '#d8d0c0']);
    if (bath) continue;
    wnd.push([cx, y + 0.62, ZB + 0.22, w * 0.55, 0.6, 0.06, '#9fc6e2']); wndF.push(i);
    const c1 = ft[Math.floor(r() * 7)], c2 = ft[Math.floor(r() * 7)], x1 = cx + (r() - 0.5) * w * 0.35;
    furn.push([x1, y + 0.16, 3.6, 0.95, 0.26, 0.5, c1]); furn.push([x1, y + 0.3, 3.3, 0.95, 0.36, 0.12, c1]); furnF.push(i, i);
    const x2 = cx + (r() < 0.5 ? -1 : 1) * w * 0.36; furn.push([x2, y + (r() < 0.5 ? 0.38 : 0.2), 2.9, 0.3, r() < 0.5 ? 0.72 : 0.36, 0.4, c2]); furnF.push(i);
  }
  for (const s of [-1, 1]) slabs.push([s * 1.6, H / 2, (ZF + ZB) / 2, 0.16, H, ZF - ZB, '#a9aeb6']);
  slabs.push([0, H / 2, ZB + 0.3, 3.1, H, 0.2, '#6d7480']);
  const std = () => new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 1, flatShading: true});
  inst(std(), slabs, true); inst(std(), parts); 
  const panM = inst(new THREE.MeshBasicMaterial({color: '#ffffff'}), panels), wndM = inst(new THREE.MeshBasicMaterial({color: '#ffffff'}), wnd), furnM = inst(std(), furn);
  const panB = panels.map((p) => Cc(p[6])), wndB = Cc('#9fc6e2'), furnB = furn.map((p) => Cc(p[6]));
  // вода: по этажам — разводка под потолком, стояки
  for (let i = 0; i < N; i++) for (const s of [-1, 1]) branch.push([s * 5.1, i * FH + 0.94, ZF - 0.12, 7.2, 0.17, 0.17, '#3f8fe8']);
  const brM = inst(new THREE.MeshBasicMaterial({color: '#ffffff'}), branch);
  // лифты: шахта посередине, две кабины и противовес-трос
  const cab = [0, 1].map((i) => { const g = new THREE.Group(); scene.add(g); box(1.15, 1.0, 1.2, 'yellow', 0, 0, 0, {parent: g, r: 0.05}); box(0.9, 0.72, 0.1, 'white', 0, 0, 0.62, {parent: g, r: 0.02, cast: false, mat: {emissive: 1, ei: 0.8}}); g.position.set(i ? 0.72 : -0.72, 10, 4.6); return g; });
  const ropes = [0, 1].map((i) => { const m = box(0.06, 1, 0.06, 'dark', i ? 0.72 : -0.72, 0, 4.6, {r: 0.01, cast: false}); return m; });
  // стояки: низ (город сам, до 6-го), подъём (насос → бак), спуск (бак → этажи)
  const wcol = (hex) => new THREE.MeshBasicMaterial({color: hex});
  const colLow = wcol('#3f8fe8'), colUp = wcol('#3f8fe8'), colDn = wcol('#3f8fe8'), dryM = wcol('#a9a29a');
  const pipeV = (x, y0, y1, m, rr = 0.26) => { const g = new THREE.CylinderGeometry(rr, rr, 1, 12); g.translate(0, 0.5, 0); const o = new THREE.Mesh(g, m); o.position.set(x, y0, ZF + 0.22); o.scale.y = y1 - y0; scene.add(o); return o; };
  const XL = -8.3, XU = -2.35, XD = 2.35;
  pipeV(XL, -2.2, 6 * FH - 0.2, colLow); pipeV(XU, BY + 0.36, TKY + 0.5, colUp);
  pipeV(XD, 0.6, H + 1.0, dryM, 0.22); const dn = pipeV(XD, 0.6, H + 1.0, colDn, 0.3);
  const hz = (x0, x1, y, m, z = ZF + 0.22, rr = 0.24) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, Math.abs(x1 - x0), 12), m); o.rotation.z = Math.PI / 2; o.position.set((x0 + x1) / 2, y, z); scene.add(o); return o; };
  hz(-1.95, XD, H + 1.0, colDn); // бак → спуск
  const beadG = new THREE.SphereGeometry(0.17, 8, 6), beadM = new THREE.MeshBasicMaterial({color: '#d8f0ff'});
  const beadsUp = Array.from({length: 22}, () => { const m = new THREE.Mesh(beadG, beadM); scene.add(m); return m; });
  const beadsLo = Array.from({length: 4}, () => { const m = new THREE.Mesh(beadG, beadM); scene.add(m); return m; });
  const beadsMn = Array.from({length: 10}, () => { const m = new THREE.Mesh(beadG, beadM); scene.add(m); return m; });
  // красная пожарная труба справа
  add(new THREE.CylinderGeometry(0.16, 0.16, H + 1.2, 10), 'red', W + 0.02, H / 2 + 0.6, ZF + 0.24, {cast: false});
  add(new THREE.CylinderGeometry(0.16, 0.16, W + 1.95, 10), 'red', (W - 1.95) / 2, H + 0.5, ZF + 0.24, {cast: false, rot: [0, 0, Math.PI / 2]});
  // линия 6-го этажа
  const mark = new THREE.Group(); scene.add(mark); for (let i = 0; i < 13; i++) { const m = new THREE.Mesh(unit, new THREE.MeshBasicMaterial({color: '#ffd54a'})); m.scale.set(1.0, 0.22, 0.2); m.position.set(-10.2 + i * 1.7, 6 * FH + 0.02, ZF + 0.62); mark.add(m); }

  // ── ванные крупным планом (50-й и 5-й этажи): раковина, кран, зеркало, унитаз
  const streams = [];
  const bathroom = (y) => {
    box(2.4, 0.03, ZF - ZB - 0.4, 'tile', 7.7, y + 0.03, (ZF + ZB) / 2, {r: 0.005, cast: false});
    for (let i = 0; i < 6; i++) box(0.012, 1.0, 0.02, 'white', 6.75 + i * 0.4, y + 0.55, ZB + 0.18, {r: 0.003, cast: false}); for (let i = 1; i < 4; i++) box(2.3, 0.012, 0.02, 'white', 7.7, y + i * 0.27, ZB + 0.18, {r: 0.003, cast: false});
    box(0.14, 0.3, 0.14, 'ceram', 7.2, y + 0.18, 4.1, {r: 0.03}); cyl(0.3, 0.18, 0.13, 'ceram', 7.2, y + 0.38, 4.15, {seg: 18}); cyl(0.24, 0.24, 0.02, 'tile', 7.2, y + 0.45, 4.15, {seg: 18, cast: false});
    cyl(0.03, 0.03, 0.2, 'chrome', 7.2, y + 0.54, 3.92, {seg: 10}); cyl(0.028, 0.028, 0.2, 'chrome', 7.2, y + 0.64, 4.0, {seg: 10, rot: [Math.PI / 2, 0, 0]}); cyl(0.034, 0.034, 0.06, 'chrome', 7.2, y + 0.61, 4.1, {seg: 10});
    for (const s of [-1, 1]) box(0.08, 0.03, 0.03, s > 0 ? 'cold' : 'hot', 7.2 + s * 0.08, y + 0.55, 3.94, {r: 0.008});
    box(0.5, 0.36, 0.03, 'chrome', 7.2, y + 0.86, ZB + 0.24, {r: 0.02, cast: false}); 
    box(0.32, 0.34, 0.16, 'ceram', 8.2, y + 0.42, 3.65, {r: 0.04}); cyl(0.2, 0.13, 0.26, 'ceram', 8.2, y + 0.17, 3.98, {seg: 16}); cyl(0.21, 0.21, 0.04, 'white', 8.2, y + 0.32, 3.98, {seg: 16}); box(0.07, 0.02, 0.05, 'chrome', 8.2, y + 0.6, 3.65, {r: 0.005});
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.14, 8), new THREE.MeshBasicMaterial({color: '#4aa6f2'})); s.position.set(7.2, y + 0.52, 4.1); scene.add(s); streams.push(s);
  };
  bathroom((N - 1) * FH); bathroom(4 * FH);
  T.tap = [7.2, (N - 1) * FH + 0.6, 4.1]; T.wc = [8.2, (N - 1) * FH + 0.5, 3.8]; T.lowtap = [7.2, 4 * FH + 0.6, 4.1];

  // ── крыша: бак с разрезом, градирня с вентилятором и паром
  for (const [a, b] of [[-1.6, -1.2], [1.6, -1.2], [-1.6, 1.4], [1.6, 1.4]]) box(0.2, 1.7, 0.2, 'steel', TKX + a, H + 0.85, TKZ + b, {r: 0.02});
  cyl(TKR + 0.1, TKR + 0.1, 0.2, 'hoop', TKX, TKY - 0.02, TKZ, {seg: 28});
  { const g = new THREE.CylinderGeometry(TKR, TKR, TKH, 28, 1, true, Math.PI / 2, Math.PI); add(g, 'tankW', TKX, TKY + TKH / 2 + 0.08, TKZ, {mat: {side: THREE.DoubleSide}});
    for (let i = 0; i < 5; i++) add(new THREE.CylinderGeometry(TKR + 0.06, TKR + 0.06, 0.12, 28, 1, true, Math.PI / 2, Math.PI), 'hoop', TKX, TKY + 0.5 + i * 0.85, TKZ, {mat: {side: THREE.DoubleSide}, cast: false}); }
  for (const s of [-1, 1]) box(0.16, TKH, 0.2, 'woodDark', TKX + s * TKR, TKY + TKH / 2 + 0.08, TKZ, {r: 0.02});
  { const g = new THREE.ConeGeometry(TKR + 0.35, 1.3, 28, 1, false); add(g, 'hoop', TKX, TKY + TKH + 0.8, TKZ); }
  const half = (m) => { const g = new THREE.CylinderGeometry(TKR - 0.16, TKR - 0.16, 1, 24, 1, false, Math.PI / 2, Math.PI); g.translate(0, 0.5, 0); const o = new THREE.Mesh(g, m); o.position.set(TKX, TKY + 0.12, TKZ + 0.02); scene.add(o); const p = new THREE.Mesh(new THREE.PlaneGeometry(2 * (TKR - 0.16), 1).translate(0, 0.5, 0), m); p.position.set(0, 0, 0.03); o.add(p); return o; };
  const wT = half(new THREE.MeshBasicMaterial({color: '#4a9cec'})), wR = half(new THREE.MeshBasicMaterial({color: '#e0604a'}));
  const resM = wR.material; wR.scale.y = RES * (TKH - 0.3); wT.position.y += wR.scale.y;
  box(5.4, 3.2, 4.6, 'cooler', CTX, CTY + 1.7, 2.6, {r: 0.06}); for (let i = 0; i < 6; i++) box(4.8, 0.16, 0.2, 'louv', CTX, CTY + 0.7 + i * 0.34, 4.98, {r: 0.02, cast: false});
  cyl(1.75, 1.95, 1.0, 'louv', CTX, CTY + 3.8, 2.6, {seg: 24, open: true, mat: {side: THREE.DoubleSide}}); cyl(0.3, 0.3, 0.5, 'dark', CTX, CTY + 4.0, 2.6, {seg: 10});
  const rotor = new THREE.Group(); rotor.position.set(CTX, CTY + 4.18, 2.6); scene.add(rotor); for (let i = 0; i < 5; i++) { const g = new THREE.Group(); g.rotation.y = i * Math.PI * 0.4; rotor.add(g); box(1.4, 0.06, 0.42, 'yellow', 0.9, 0, 0, {parent: g, r: 0.02, cast: false, rot: [0.3, 0, 0]}); }
  const steam = smoke(CTX, CTY + 4.8, 2.6, 8, 2.0);
  hz(XD, CTX - 1.4, H + 1.0, colDn, ZF + 0.22, 0.18);

  // ── улица слева: гидрант и вёдра
  const HX = -13.4, HZ = 3.4;
  cyl(0.19, 0.22, 0.12, 'red', HX, 0.08, HZ, {seg: 14}); cyl(0.14, 0.15, 0.55, 'red', HX, 0.4, HZ, {seg: 14}); cyl(0.05, 0.17, 0.14, 'red', HX, 0.74, HZ, {seg: 14}); cyl(0.04, 0.04, 0.08, 'yellow', HX, 0.84, HZ, {seg: 6});
  cyl(0.08, 0.08, 0.16, 'yellow', HX + 0.2, 0.52, HZ, {seg: 12, rot: [0, 0, Math.PI / 2]}); cyl(0.07, 0.07, 0.1, 'red', HX, 0.52, HZ + 0.17, {seg: 12, rot: [Math.PI / 2, 0, 0]});
  const jetC = new THREE.CatmullRomCurve3([[0.27, 0.52], [0.42, 0.5], [0.56, 0.4], [0.64, 0.2]].map(([a, b]) => new THREE.Vector3(HX + a, b, HZ))); const jet = new THREE.Mesh(new THREE.TubeGeometry(jetC, 14, 0.045, 8), new THREE.MeshBasicMaterial({color: '#6fbdf6'})); scene.add(jet);
  const bucket = (x, z, role, full) => { cyl(0.2, 0.14, 0.32, role, x, 0.18, z, {seg: 16, open: true, mat: {side: THREE.DoubleSide}}); cyl(0.14, 0.14, 0.02, role, x, 0.04, z, {seg: 16}); if (full) cyl(0.18, 0.18, 0.02, 'wmain', x, 0.28, z, {seg: 16, cast: false}); add(new THREE.TorusGeometry(0.2, 0.012, 6, 16, Math.PI), 'chrome', x, 0.33, z, {cast: false, rot: [-0.5, 0, 0]}); };
  bucket(HX + 0.66, HZ, 'motor', 1); bucket(HX + 1.25, HZ + 0.35, 'red', 1); bucket(HX + 1.75, HZ - 0.15, 'motor2', 1); bucket(HX - 0.35, HZ + 1.0, 'white', 1); bucket(HX - 0.7, HZ + 0.6, 'yellow', 0);
  T.hydr = [HX, 0.7, HZ]; T.bucket = [HX + 1.25, 0.3, HZ + 0.35];
  box(400, 0.12, 5, 'asphalt', 0, 0.07, -12, {r: 0.02, cast: false}); box(5, 0.1, 300, 'asphalt', -20, 0.08, -154, {r: 0.02, cast: false}); box(5, 0.1, 300, 'asphalt', 20, 0.08, -154, {r: 0.02, cast: false});
  for (const x of [-16.5, -11, 11.5, 16]) tree(x, 0, -1.5, 1.5, 0.8, 100 + x);

  { const r = rnd(8); for (let i = 0; i < 26; i++) box(0.12 + r() * 0.3, 0.1 + r() * 0.2, 0.2, i % 3 ? 'l3' : 'l1', PX - 4 + r() * 9, BY - 0.35 - r() * 2.4, ZF, {r: 0.05, cast: false, rot: [0, 0, r()]}); }
  // ── город за башней
  const cTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#bdb6aa'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#4c6680'; for (let x = 3; x < 64; x += 16) g.fillRect(x, 6, 12, 44); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })();
  const lit = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); const q = rnd(9); for (let y = 0; y < 2; y++) for (let x = 3; x < 128; x += 16) if (q() < 0.55) { g.fillStyle = '#ffcf80'; g.fillRect(x, y * 64 + 6, 12, 44); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.5, 0.5); return t; })();
  const bmats = ['#c9a487', '#a9aab4', '#d8cdbb', '#8f7f78', '#b9b1a4'].map((col) => { const m = new THREE.MeshStandardMaterial({color: col, map: cTex, roughness: 1, flatShading: true, emissive: new THREE.Color('#ffffff'), emissiveMap: lit}); m.userData.base = 0.18; K.wins.push(m); return m; });
  const bld = (x, z, w, d, h, k) => { const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const f = Math.floor(i / 4); uv.setXY(i, uv.getX(i) * Math.round((f < 2 ? d : w) / 2.5), uv.getY(i) * Math.round(h / 1.6)); } g.translate(x, h / 2, z); const m = new THREE.Mesh(g, bmats[((k % 5) + 5) % 5]); m.receiveShadow = true; m.castShadow = true; scene.add(m); box(w + 0.3, 0.3, d + 0.3, 'roofT', x, h + 0.15, z, {r: 0.02, cast: false}); };
  const r1 = rnd(7);
  for (let bx = -8; bx <= 7; bx++) for (let bz = -10; bz <= 0; bz++) for (const [ox, oz] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) {
    const x = bx * 30 + 15 + (bx < 0 ? 0 : 0) + ox + (Math.abs(bx * 30 + 15) < 1 ? 0 : 0), z = bz * 30 - 26 + oz; const cx = Math.abs(Math.abs(x) - 20) < 7.5; if (cx || z > -18) continue;
    const near = Math.hypot(x, z) < 60; const w = 8 + r1() * 3, d = 8 + r1() * 3, h = near ? 6 + r1() * 9 : 8 + r1() * 16 + (r1() < 0.16 ? 18 : 0); bld(x, z, w, d, h, bx * 7 + bz * 3 + (ox > 0 ? 1 : 0) + 40);
    if (h < 16 && r1() < 0.5) { cyl(0.7, 0.7, 1.3, 'wood', x + 1.5, h + 1.0, z, {seg: 8, cast: false}); add(new THREE.ConeGeometry(0.8, 0.6, 8), 'woodDark', x + 1.5, h + 1.95, z, {cast: false}); }
  }
  // соседние дома вдоль улицы у самого среза
  for (const [x, w, h, k] of [[-31, 11, 13, 1], [-43, 11, 19, 2], [-55, 11, 10, 3], [-67, 11, 16, 4], [31, 11, 16, 2], [43, 11, 11, 4], [55, 11, 21, 0], [67, 11, 12, 1]]) bld(x, -0.5, w, 11, h, k);
  const tall = (x, z, steps, col) => steps.forEach(([w, h0, h1]) => box(w, h1 - h0, w, col, x, (h0 + h1) / 2, z, {r: 0.05}));
  tall(34, -150, [[9, 0, 48], [6, 48, 56], [4.6, 56, 60]], 'chrys'); for (let i = 0; i < 4; i++) add(new THREE.CylinderGeometry(0.4, 2.3 - i * 0.4, 1.8, 4, 1, false), 'chrys', 34, 60.8 + i * 1.6, -150, {rot: [0, Math.PI / 4, 0], cast: false}); add(new THREE.ConeGeometry(0.35, 7, 6), 'steel', 34, 69.5, -150, {cast: false});
  tall(-46, -210, [[16, 0, 22], [11, 22, 72], [8, 72, 82], [5, 82, 88]], 'chrys'); add(new THREE.CylinderGeometry(0.4, 1.1, 9, 8), 'steel', -46, 92, -210, {cast: false});
  hills(K, 'hillFar', -330, -400, (x, z) => 6 + 18 * (0.5 + 0.5 * Math.sin(x * 0.01 + 0.4)) + 6 * vnoise(x * 0.015, 5, z * 0.02), 10);
  const cars = []; for (let i = 0; i < 8; i++) { const c = new THREE.Group(); scene.add(c); box(1.3, 0.42, 0.6, i % 3 === 1 ? 'carBody' : 'taxi', 0, 0.34, 0, {parent: c, r: 0.08}); box(0.7, 0.3, 0.52, 'glassDark', -0.05, 0.68, 0, {parent: c, r: 0.06}); cars.push(c); }
  const clouds = [cloud(sky, -80, 112, -240, 9, 51), cloud(sky, 50, 124, -260, 11, 52), cloud(sky, 130, 100, -220, 9, 53), cloud(sky, -160, 118, -270, 10, 54)];

  const cB = Cc('#3f8fe8'), cDry = Cc('#c9482f'), cGray = Cc('#a9a29a'), cHot = Cc('#f0743a'), cDark = Cc('#2a3040'), cW = Cc('#ffffff'), tmp = Cc('#fff');
  const animate = (q) => {
    const t = q.t ?? 0, pump = sm(q.pump ?? 1), wl = q.wl ?? N, lv = q.level ?? 1, heat = sm(q.heat ?? 0), em = q.empty ?? 0, bo = sm(q.blackout ?? 0), fan = q.fan ?? 1;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.5 + 0.2 * i); });
    colUp.color.copy(cGray).lerp(cB, pump);
    beadsUp.forEach((m, i) => { const u = ((t * 0.16 + i / 22) % 1 + 1) % 1; m.position.set(XU, lerp(BY + 0.8, TKY, u), ZF + 0.42); m.scale.setScalar(Math.max(0.001, pump * Math.min(1, u * 12, (1 - u) * 12))); });
    beadsLo.forEach((m, i) => { const u = ((t * 0.3 + i / 4) % 1 + 1) % 1; m.position.set(XL, lerp(-1.8, 6 * FH - 0.6, u), ZF + 0.42); m.scale.setScalar(Math.max(0.001, Math.min(1, u * 8, (1 - u) * 8))); });
    beadsMn.forEach((m, i) => { const u = ((t * 0.12 + i / 10) % 1 + 1) % 1; m.position.set(lerp(BX0 - 34, BX0 - 0.4, u), -2.2, ZF + 0.42); m.scale.setScalar(1.25 * Math.max(0.001, Math.min(1, u * 12, (1 - u) * 12))); });
    // столб в спускном стояке и разводка этажей
    const topY = Math.min(H + 1.0, wl >= N - 0.05 ? H + 1.0 : wl * FH); dn.scale.y = Math.max(0.01, topY - 0.6);
    colDn.color.copy(cB);
    for (let i = 0; i < N; i++) { const has = i < 6 ? 1 : Math.min(1, Math.max(0, wl - i)); tmp.copy(cDry).lerp(cB, has); brM.setColorAt(i * 2, tmp); brM.setColorAt(i * 2 + 1, tmp); }
    brM.instanceColor.needsUpdate = true;
    const fl = []; for (let i = 0; i < N; i++) { const off = i < 6 ? 0 : Math.min(1, Math.max(0, em * (N - 6 + 1) - (N - 1 - i))); const h = heat * (0.35 + 0.5 * i / N); fl.push([Math.max(off, bo), h]); }
    panB.forEach((c, k) => { const [o, h] = fl[panF[k]]; panM.setColorAt(k, tmp.copy(c).lerp(cHot, h).lerp(cDark, o * 0.88)); }); panM.instanceColor.needsUpdate = true;
    furnB.forEach((c, k) => { const [o, h] = fl[furnF[k]]; furnM.setColorAt(k, tmp.copy(c).lerp(cHot, h * 0.5).lerp(cDark, o * 0.7)); }); furnM.instanceColor.needsUpdate = true;
    for (let k = 0; k < wndF.length; k++) { const [o, h] = fl[wndF[k]]; wndM.setColorAt(k, tmp.copy(wndB).lerp(cHot, h * 0.4).lerp(cDark, o * 0.7)); } wndM.instanceColor.needsUpdate = true;
    cab.forEach((g, i) => { const y = liftY(t, i); g.position.y = bo > 0.5 ? (i ? 22 : 37) : y; ropes[i].scale.y = H - g.position.y - 0.6; ropes[i].position.y = (H + g.position.y + 0.4) / 2; });
    mark.scale.set(Math.max(0.001, sm(q.mark ?? 0)), 1, 1); mark.visible = (q.mark ?? 0) > 0.01;
    // бак: верх — обычная вода, низ — пожарный запас
    const up = Math.max(0, lv - RES) * (TKH - 0.3); wT.scale.y = Math.max(0.001, up); wT.visible = up > 0.02; resM.color.copy(cB).lerp(cDry, sm(q.resHl ?? 0)); if ((q.resHl ?? 0) < 0.01) resM.color.set('#4a9cec');
    rotor.rotation.y = q.fang ?? t * 7; steam(t, fan);
    shield.position.y = (1 - sm(q.door ?? 1)) * 2.05; shield.visible = (q.door ?? 1) > 0.02; shield.scale.y = 1;
    lampOn[0].color.set(pump > 0.5 ? '#5cff86' : '#ff4a36'); lampOn[1].color.set((q.spare ?? 0) > 0.5 ? '#5cff86' : '#ffd54a');
    const tp = q.tap ?? 1; const sp = tp > 0.98 ? 1 : tp < 0.02 ? 0 : tp * (0.6 + 0.4 * Math.sin(t * 9)); streams[0].scale.set(Math.max(0.001, sp), 1, Math.max(0.001, sp)); streams[0].visible = sp > 0.02;
    jet.visible = (q.hyd ?? 1) > 0.5; bmats.forEach((m) => { if (bo > 0.02) m.emissiveIntensity *= 1 - bo; });
    cars.forEach((c, i) => { const u = (((i * 41 + t * (7 + i % 3)) % 240) + 240) % 240 - 120; c.position.set(i % 2 ? -u : u, 0.12, i % 2 ? -13 : -11); c.rotation.y = i % 2 ? Math.PI : 0; });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
