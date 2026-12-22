// @ts-nocheck
// Мир «Дом из соломы» (22.12, «Хм, интересно!»): дача зимой, 1 ед. = 1 м. Дом 6×5 м из тюков соломы, передняя стена
// срезана по z=0 («аквариум»): видны торцы боковых стен — штукатурка | тюки | штукатурка, комната, печка, крыша в разрезе.
// Справа от дома — образец кирпичной стены, толщина растёт 0,51 → 3 м (q.bw). Слева — рыхлая куча соломы (q.heap — вспыхивает
// и сгорает), горелка бьёт в штукатурку левой стены (q.flame, пятно q.spot, часы q.clock 0..120 мин), обугленный край на торце (q.edge),
// сырость внизу (q.wet, капли с крыши).
// q: t, plaster (0..1 штукатурка), therm, tOut, tIn, leak (стрелки тепла), lens, brick (0..1 появление образца), bw (0..1 толщина),
//    heap, flame, spot, clock, edge, wet
import * as THREE from 'three';
import {makeKit, hills, fence, house, rnd, sm, lerp, vnoise} from '../kit';

export const NEAR = 0.3;
const cl = (v) => Math.min(1, Math.max(0, v));
const DS = THREE.DoubleSide;
const Y0 = 0.4, BH = 0.36, ROWS = 7, YT = Y0 + BH * ROWS; // цоколь, высота тюка, верх стен 2.92
const XO = 3.0, WT = 0.45, ZB = -5.0;                     // наружная грань боковых стен, толщина, задняя грань
const BX0 = 3.75, BZ = -2.6;                               // кирпичный образец: левая грань, глубина
const bwOf = (v) => lerp(0.51, 3.0, sm(v));
const ridgeY = 4.55, eaveX = 3.55, eaveY = 2.78;
const roofY = (x) => lerp(ridgeY, eaveY, Math.abs(x) / eaveX);

export const T = {
  house: [0, 3.4, -2.5], wallL: [-2.78, 2.2, 0], wallR: [2.78, 2.2, 0], bale: [-2.78, 1.3, 0], plaster: [-3.045, 1.0, 0],
  tOut: [-3.8, 2.1, 0.9], tIn: [-1.9, 2.05, -4.42], lens: [-2.78, 1.55, 0.3], stove: [1.7, 1.0, -3.9],
  brick: [BX0 + 0.25, 2.4, 0], brick3: [BX0 + 1.5, 3.0, 0], heap: [-6.3, 0.7, 1.3], edge: [-2.97, 1.5, 0],
  burner: [-4.45, 1.4, -1.0], spot: [-3.09, 1.4, -1.0], clock: [-5.0, 2.25, 0.3], wet: [-2.8, 0.7, 0], wetOut: [-3.09, 0.65, -2.5],
};
export const CAMS = {
  front: {pos: [0, 2.2, 11.5], look: [0, 1.9, -2.5], fov: 46},
  wide: {pos: [-3.5, 3.6, 19], look: [0.5, 2.0, -4], fov: 42},
  wallL: {pos: [-1.5, 1.8, 3.4], look: [-2.8, 1.55, -0.3], fov: 42},
  inside: {pos: [0.4, 1.8, 6.2], look: [-0.6, 1.5, -3], fov: 44},
  therm: {pos: [-2.9, 1.9, 6.8], look: [-2.8, 1.55, -1.2], fov: 42},
  lens: {pos: [-2.5, 1.65, 2.5], look: [-2.8, 1.5, 0], fov: 42},
  cmp: {pos: [4.4, 2.0, 9.8], look: [4.5, 1.7, -0.8], fov: 42},
  cmp2: {pos: [4.6, 2.2, 10.4], look: [4.7, 1.8, -0.8], fov: 42},
  heap: {pos: [-5.6, 1.6, 5.0], look: [-6.3, 0.7, 1.2], fov: 42},
  heap2: {pos: [-5.2, 1.7, 5.6], look: [-5.6, 0.9, 0.6], fov: 42},
  charCut: {pos: [-2.1, 1.75, 2.3], look: [-2.95, 1.45, 0], fov: 42},
  charCut2: {pos: [-2.4, 1.7, 1.9], look: [-3.0, 1.45, 0], fov: 42},
  burn: {pos: [-7.0, 2.0, 3.0], look: [-3.8, 1.4, -1.0], fov: 42},
  wet: {pos: [-5.4, 1.3, 3.8], look: [-3.0, 0.8, -0.8], fov: 42},
  ask: {pos: [1.6, 2.5, 14.5], look: [1.6, 1.8, -2], fov: 44},
};
export const ORBITS = {
  hook: {c: [0, 2.6, -2.4], r: [15.5, 12.5], h: [3.2, 1.2], a: [-52, -6], fov: 46},
  mid: {c: [-3.6, 1.4, -0.9], r: [6.6, 6.2], h: [1.4, 0.7], a: [-78, -28], fov: 42},
  fin: {c: [0, 2.6, -2.4], r: [12.5, 15.5], h: [1.2, 3.2], a: [-6, -52], fov: 46},
};

const arrowGeo = (len, w) => { const s = new THREE.Shape(), hw = w / 2, hl = w * 1.1; s.moveTo(0, -hw * 0.45); s.lineTo(len - hl, -hw * 0.45); s.lineTo(len - hl, -hw); s.lineTo(len, 0); s.lineTo(len - hl, hw); s.lineTo(len - hl, hw * 0.45); s.lineTo(0, hw * 0.45); s.closePath(); return new THREE.ShapeGeometry(s); };
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return {t, c}; };

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 70; scene.fog.far = 230; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -26; c.right = 26; c.top = 26; c.bottom = -26; c.far = 140; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, {grass: '#eef2f7', hillMid: '#e6edf4', hillFar: '#d9e3ee', snowF: '#f2f6fb', stone: '#8f8a84', post: '#7a5638',
    plinth: '#9a948c', beam: '#8a5f3c', floorW: '#b07c4e', roofR: '#8c3b2e', roofU: '#a7774c', iron: '#3c3f46', gasR: '#c8412f',
    rug: '#a8483c', table: '#9a6a42', barrel: '#6f8fae', shovel: '#c0413a', logs: '#8b5e3c', logEnd: '#d9b98a', ashC: '#4a4440', stand: '#555a63', fireD: '#ff9a3c', lampG: '#ffe0a0', x: '#d6b25a'});
  const {add, box, cyl, blob, tree, fir, cloud, smoke} = K;

  // ── земля под снегом (без среза), чуть неровная вдали от дома
  { const g = new THREE.PlaneGeometry(160, 110, 80, 55); g.rotateX(-Math.PI / 2); g.translate(0, 0, -15); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.max(0, Math.hypot(x / 1.4, z + 2.5) - 9); p.setY(i, -0.02 + Math.min(1, d / 10) * 0.25 * vnoise(x * 0.15, 1, z * 0.15)); }
    g.computeVertexNormals(); add(g, 'snowF', 0, 0, 0, {cast: false}); }
  hills(K, 'hillMid', -70, -110, (x, z) => 0.3 + 6 * sm((-z - 70) / 30) * (0.55 + 0.45 * Math.sin(x * 0.07 + 0.8)) + vnoise(x * 0.12, 0, z * 0.12), 3);
  hills(K, 'hillFar', -105, -200, (x, z) => 4 + 18 * sm((-z - 105) / 60) * (0.55 + 0.45 * Math.sin(x * 0.04 + 2.5)) + 2 * vnoise(x * 0.06, 3, z * 0.06), 6);

  // ── текстуры: солома, кирпич
  const strawTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d6b25a'; g.fillRect(0, 0, w, h); const r = rnd(17); g.lineCap = 'round';
    for (let i = 0; i < 900; i++) { const c = ['#e6c66e', '#c99f48', '#ecd48a', '#bf9443', '#dcb965'][i % 5]; g.strokeStyle = c; g.lineWidth = 1.5 + r() * 1.5;
      const x = r() * w, y = r() * h, a = (r() - 0.5) * 0.9, L = 8 + r() * 22; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
    g.fillStyle = 'rgba(120,84,40,0.55)'; for (const u of [0.28, 0.72]) g.fillRect(u * w - 2, 0, 4, h); }).t;
  const strawM = new THREE.MeshStandardMaterial({map: strawTex, roughness: 1, emissive: new THREE.Color('#6a4a14'), emissiveIntensity: 0.18});
  const brickTex = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#d9cfc2'; g.fillRect(0, 0, w, h); const r = rnd(5); const rh = h / 4;
    for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { const x = i * 128 + (j % 2) * 64 + 3, y = j * rh + 3; g.fillStyle = ['#a8523a', '#b35c40', '#9c4a35'][(i + j * 3 + 9) % 3]; g.fillRect(x, y, 122, rh - 6); } }).t;
  brickTex.wrapS = brickTex.wrapT = THREE.RepeatWrapping;
  const brickFrontM = new THREE.MeshStandardMaterial({map: brickTex, roughness: 0.95});
  const brickTex2 = brickTex.clone(); brickTex2.needsUpdate = true;
  const brickBodyM = new THREE.MeshStandardMaterial({map: brickTex2, roughness: 0.95});
  const plasterM = new THREE.MeshStandardMaterial({color: '#ecdcbc', roughness: 0.95});
  const plasterInM = new THREE.MeshStandardMaterial({color: '#f3e8d2', roughness: 0.95, emissive: new THREE.Color('#5a3d1c'), emissiveIntensity: 0.12});

  // ── цоколь, пол, верхний брус
  box(2 * XO + 0.3, 0.5, -ZB + 0.25, 'plinth', 0, Y0 - 0.25 - 0.005, ZB / 2 - 0.125 + 0.0, {r: 0.03});
  box(2 * (XO - WT) - 0.08, 0.05, -ZB - WT - 0.06, 'floorW', 0, Y0 + 0.02, (ZB + WT) / 2 - 0.03, {r: 0.005});
  box(2.6, 0.02, 1.7, 'rug', -0.5, Y0 + 0.06, -3.0, {r: 0.005, cast: false});

  // ── тюки: ряды со сдвигом в полтюка
  const bales = [];
  const baleRow = (ax, a0, a1, fixed, row, along) => { const L = a1 - a0, n = Math.round(L / 0.9), len = L / n, off = (row % 2) * len / 2;
    const cuts = [a0]; for (let k = 0; k <= n + 1; k++) { const c = a0 + off + k * len; if (c > a0 + 0.05 && c < a1 - 0.05) cuts.push(c); } cuts.push(a1);
    for (let i = 0; i + 1 < cuts.length; i++) { const s = cuts[i], e = cuts[i + 1], c = (s + e) / 2, l = e - s - 0.012, y = Y0 + BH * (row + 0.5);
      const g = along === 'z' ? K.rbox(WT, BH - 0.012, l, 0.035) : K.rbox(l, BH - 0.012, WT, 0.035);
      const m = along === 'z' ? add(g, 'x', fixed, y, c, {material: strawM}) : add(g, 'x', c, y, fixed, {material: strawM}); bales.push(m); } };
  for (let r = 0; r < ROWS; r++) { baleRow('z', ZB, 0, -XO + WT / 2, r, 'z'); baleRow('z', ZB, 0, XO - WT / 2, r, 'z'); baleRow('x', -XO + WT, XO - WT, ZB + WT / 2, r, 'x'); }
  box(2 * XO + 0.1, 0.12, 0.3, 'beam', 0, YT + 0.06, ZB + 0.2, {r: 0.01}); for (const s of [-1, 1]) box(0.3, 0.12, -ZB, 'beam', s * (XO - 0.22), YT + 0.06, ZB / 2, {r: 0.01});

  // ── штукатурка: снаружи и внутри, растёт снизу вверх (q.plaster)
  const plasters = [];
  const pl = (w, d, x, z, inner) => { const g = new THREE.BoxGeometry(w, YT - Y0, d); g.translate(0, (YT - Y0) / 2, 0); const m = new THREE.Mesh(g, inner ? plasterInM : plasterM); m.position.set(x, Y0, z); m.castShadow = m.receiveShadow = true; scene.add(m); plasters.push(m); return m; };
  pl(0.05, -ZB + 0.07, -XO - 0.045, ZB / 2 - 0.035, false); pl(0.05, -ZB + 0.07, XO + 0.045, ZB / 2 - 0.035, false); pl(2 * XO + 0.14, 0.05, 0, ZB - 0.045, false);
  pl(0.05, -ZB - WT - 0.03, -XO + WT + 0.045, (ZB + WT) / 2 - 0.015, true); pl(0.05, -ZB - WT - 0.03, XO - WT - 0.045, (ZB + WT) / 2 - 0.015, true); pl(2 * (XO - WT) - 0.18, 0.05, 0, ZB + WT + 0.045, true);
  // окна-обманки на боковых стенах (рама выступает из штукатурки)
  for (const s of [-1, 1]) { const x = s * (XO + 0.1); box(0.08, 1.0, 1.1, 'white', x, 1.75, -3.6, {r: 0.01}); box(0.06, 0.86, 0.96, 'glass', x + s * 0.03, 1.75, -3.6, {mat: {emissive: 1, win: 1, ei: 0.85}, cast: false});
    box(0.05, 0.86, 0.05, 'white', x + s * 0.05, 1.75, -3.6, {r: 0.005}); box(0.24, 0.06, 1.24, 'snowF', x + s * 0.1, 1.22, -3.6, {r: 0.02, cast: false}); }

  // ── крыша: два ската (срез спереди), снег, задний фронтон
  const ang = Math.atan2(ridgeY - eaveY, eaveX), len = Math.hypot(eaveX, ridgeY - eaveY) + 0.1;
  for (const s of [-1, 1]) { const cx = s * eaveX / 2, cy = (ridgeY + eaveY) / 2 + 0.14;
    const m = box(len, 0.26, -ZB + 0.45, 'roofR', cx, cy, ZB / 2 - 0.22, {r: 0.01}); m.rotation.z = -ang * s;
    const u = box(len - 0.1, 0.04, -ZB + 0.4, 'roofU', cx, cy - 0.17, ZB / 2 - 0.2, {r: 0.005}); u.rotation.z = -ang * s;
    const sn = box(len - 0.3, 0.14, -ZB + 0.2, 'snowF', cx + Math.sin(ang) * s * 0.2, cy + Math.cos(ang) * 0.2, ZB / 2 - 0.25, {r: 0.05, cast: false}); sn.rotation.z = -ang * s; }
  { const sh = new THREE.Shape(); sh.moveTo(-XO - 0.07, 0); sh.lineTo(XO + 0.07, 0); sh.lineTo(0, ridgeY - YT - 0.05); sh.closePath();
    add(new THREE.ExtrudeGeometry(sh, {depth: 0.5, bevelEnabled: false}), 'x', 0, YT + 0.12, ZB - 0.07, {material: plasterM}); }

  // ── комната: печка с трубой, стол, полка, лампа
  box(0.62, 0.72, 0.5, 'iron', 1.7, Y0 + 0.4, -3.9, {r: 0.03});
  const fireDoor = box(0.3, 0.24, 0.02, 'fireD', 1.7, Y0 + 0.38, -3.64, {mat: {emissive: 1, ei: 1.4}, cast: false, r: 0.005});
  fireDoor.material = new THREE.MeshStandardMaterial({color: '#ff9a3c', emissive: new THREE.Color('#ff7a1e'), emissiveIntensity: 1.3});
  cyl(0.08, 0.08, roofY(1.7) - Y0 - 0.76 + 0.9, 'iron', 1.7, (Y0 + 0.76 + roofY(1.7) + 0.9) / 2, -3.9, {seg: 10});
  const csmoke = smoke(1.75, roofY(1.7) + 1.0, -3.9, 5, 0.8);
  box(1.2, 0.05, 0.7, 'table', -0.5, Y0 + 0.78, -3.0, {r: 0.01}); for (const dx of [-0.52, 0.52]) for (const dz of [-0.28, 0.28]) box(0.05, 0.75, 0.05, 'table', -0.5 + dx, Y0 + 0.4, -3.0 + dz, {r: 0.005});
  cyl(0.11, 0.13, 0.18, 'shovel', -0.3, Y0 + 0.9, -3.0, {seg: 12}); cyl(0.07, 0.07, 0.02, 'shovel', -0.3, Y0 + 1.0, -3.0, {seg: 10});
  for (const x of [-1.45, 0.45]) { box(0.42, 0.04, 0.42, 'table', x, Y0 + 0.47, -3.0, {r: 0.01}); box(0.04, 0.5, 0.42, 'table', x + (x < 0 ? -0.2 : 0.2), Y0 + 0.74, -3.0, {r: 0.005});
    for (const dx of [-0.18, 0.18]) for (const dz of [-0.18, 0.18]) box(0.04, 0.45, 0.04, 'table', x + dx, Y0 + 0.23, -3.0 + dz, {r: 0.005}); }
  box(1.0, 0.04, 0.22, 'table', 0.6, Y0 + 1.65, ZB + WT + 0.2, {r: 0.005});
  for (const [dx, c] of [[0.25, 'shovel'], [0.55, 'barrel'], [0.85, 'logEnd']]) cyl(0.06, 0.06, 0.18, c, dx + 0.05, Y0 + 1.76, ZB + WT + 0.2, {seg: 10});
  const lamp = add(new THREE.SphereGeometry(0.09, 12, 8), 'lampG', -0.4, YT - 0.5, -3.0, {cast: false}); lamp.material = new THREE.MeshStandardMaterial({color: '#ffe0a0', emissive: new THREE.Color('#ffc870'), emissiveIntensity: 1.5});
  cyl(0.06, 0.22, 0.16, 'roofR', -0.4, YT - 0.38, -3.0, {seg: 12, open: true}); cyl(0.006, 0.006, 0.6, 'iron', -0.4, YT - 0.0, -3.0, {seg: 4});

  // ── двор: дрова, санки, бочка, ели, деревья, кирпичный сосед, забор, облака
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6 - (j % 2); i++) { const m = cyl(0.11, 0.11, 0.9, 'logs', -6.8 + 0.0, 0.12 + j * 0.2, -4.6 + i * 0.23 + (j % 2) * 0.11, {seg: 8, rot: [0, 0, Math.PI / 2]}); }
  box(1.05, 0.08, 1.45, 'snowF', -6.8, 0.92, -4.1, {r: 0.04, cast: false});
  cyl(0.33, 0.33, 0.9, 'barrel', 4.2 + 3.4, 0.45, -4.2, {seg: 14}); add(blob(0.36, 91, 0.12, 1.3, 1, 0.45, 1), 'snowF', 7.6, 0.95, -4.2, {cast: false});
  { const g = new THREE.Group(); g.position.set(-1.5, 0.02, 4.0); g.rotation.y = 0.7; scene.add(g);
    for (const s of [-1, 1]) K.tube([[-0.6, 0.03, s * 0.22], [0.5, 0.03, s * 0.22], [0.7, 0.15, s * 0.22]], 0.025, 'shovel', {parent: g, n: 10, rs: 5});
    box(1.0, 0.04, 0.5, 'post', 0, 0.2, 0, {parent: g, r: 0.01}); for (const x of [-0.4, 0.3]) for (const s of [-1, 1]) box(0.04, 0.17, 0.04, 'shovel', x, 0.11, s * 0.22, {parent: g, r: 0.005}); }
  { const g = new THREE.Group(); g.position.set(15, 0, -18); g.rotation.y = -0.5; scene.add(g); house(K, 0, -3, 3, {parent: g, wall: 'brick', snow: true}); }
  const nsmoke = smoke(15.9, 6.6, -19.2, 5, 1.1);
  fence(K, () => 0, -24, -9, -12, true); fence(K, () => 0, 9, 26, -12, true);
  for (const [x, z, h, s] of [[-11, -8, 5.5, 31], [10.5, -6, 6.0, 32], [-17, -26, 7, 33], [21, -30, 6, 34], [-4, -38, 7.5, 35], [26, -16, 6.5, 36]]) tree(x, -0.1, z, h, 2.4, s, {bare: true, snow: true});
  { const r = rnd(9); for (let i = 0, n = 0; i < 300 && n < 26; i++) { const x = lerp(-55, 55, r()), z = lerp(-66, -30, r()); if (Math.abs(x) < 7) continue; fir(x, -0.05, z, 1.8 + r() * 1.4, true); n++; } }
  const clouds = [cloud(sky, -24, 30, -90, 4, 51), cloud(sky, 16, 34, -100, 5, 52), cloud(sky, 40, 28, -80, 3.6, 53)];

  // ── кирпичный образец (на своём цоколе), растёт вправо; рулетка сверху
  const brickG = new THREE.Group(); scene.add(brickG);
  const bPl = box(1, 0.5, -BZ + 0.2, 'plinth', 0, -0.255 + Y0, BZ / 2 - 0.1, {parent: brickG, r: 0.02});
  const bBody = new THREE.Mesh(new THREE.BoxGeometry(1, YT - Y0, -BZ - 0.02), brickBodyM); bBody.geometry.translate(0.5, (YT - Y0) / 2, (BZ - 0.02) / 2); bBody.position.set(BX0, Y0, -0.02); bBody.castShadow = bBody.receiveShadow = true; brickG.add(bBody);
  const bFront = new THREE.Mesh(new THREE.PlaneGeometry(1, YT - Y0), brickFrontM); bFront.geometry.translate(0.5, (YT - Y0) / 2, 0); bFront.position.set(BX0, Y0, 0.002); brickG.add(bFront);
  const tapeM = new THREE.MeshBasicMaterial({color: '#f2c230'});
  const tape = new THREE.Mesh(new THREE.BoxGeometry(1, 0.05, 0.05), tapeM); tape.geometry.translate(0.5, 0, 0); tape.position.set(BX0, YT + 0.12, 0.06); brickG.add(tape);
  const tick0 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.05), tapeM); tick0.position.set(BX0, YT + 0.12, 0.06); brickG.add(tick0);
  const tick1 = tick0.clone(); brickG.add(tick1);

  // ── градусники
  const thermo = (x, y, z, w, hgt, post, ry = 0) => { const {t, c} = canvasTex(200, 330, () => {}); const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
    box(w + 0.07, hgt + 0.08, 0.05, 'woodDark', 0, 0, -0.035, {parent: g, r: 0.02});
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, hgt), new THREE.MeshBasicMaterial({map: t})); face.renderOrder = 8; g.add(face);
    let last = null; const draw = (v) => { const r = Math.round(v); if (r === last) return; last = r; const ctx = c.getContext('2d'); ctx.fillStyle = '#fbf6ec'; ctx.fillRect(0, 0, 200, 330);
      ctx.strokeStyle = '#3a3f4c'; ctx.lineWidth = 6; ctx.strokeRect(5, 5, 190, 320);
      ctx.fillStyle = '#e8edf2'; ctx.fillRect(28, 40, 24, 230); ctx.beginPath(); ctx.arc(40, 282, 22, 0, 7); ctx.fillStyle = '#d8382e'; ctx.fill();
      const hh = Math.max(0, Math.min(1, (r + 30) / 60)) * 220; ctx.fillRect(32, 272 - hh, 16, hh + 5);
      ctx.font = 'bold 86px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = r > 0 ? '#d0482e' : '#2f6fc4'; ctx.fillText((r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r), 125, 196);
      ctx.font = 'bold 44px sans-serif'; ctx.fillText('°C', 125, 250); t.needsUpdate = true; };
    if (post) cyl(0.05, 0.05, 1.6, 'post', 0, -1.1, -0.08, {parent: g, seg: 6});
    return {g, draw}; };
  const tOut = thermo(-3.8, 2.0, 0.9, 0.55, 0.9, true, 0.15), tIn = thermo(-1.9, 2.0, ZB + WT + 0.1, 0.5, 0.82, false);

  // ── стрелки тепла: внутри толстые, снаружи через солому — тонкие
  const hotM = new THREE.MeshBasicMaterial({color: '#f07a3c', side: DS, transparent: true, opacity: 0.92, depthWrite: false});
  const leakM = new THREE.MeshBasicMaterial({color: '#f6a66e', side: DS, transparent: true, opacity: 0.85, depthWrite: false});
  const arrows = [];
  for (const s of [-1, 1]) for (const y of [1.1, 2.1]) {
    const a = new THREE.Mesh(arrowGeo(1.15, 0.36), hotM); a.position.set(s * 1.35, y, 0.08); a.rotation.z = s < 0 ? Math.PI : 0; a.renderOrder = 12; scene.add(a);
    const b = new THREE.Mesh(arrowGeo(0.5, 0.11), leakM); b.position.set(s * (XO + 0.12), y, 0.08); b.rotation.z = s < 0 ? Math.PI : 0; b.renderOrder = 12; scene.add(b);
    arrows.push({a, b}); }

  // ── лупа: солома под увеличением, между соломинками — воздух
  const lensTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#cfe6f7'; g.fillRect(0, 0, w, h); const r = rnd(12);
    for (let i = 0; i < 26; i++) { const y = 20 + i * 18 + (r() - 0.5) * 6, x0 = -40 + r() * 60, a = (r() - 0.5) * 0.25, L = 420 + r() * 120, wd = 10 + r() * 4;
      g.save(); g.translate(x0, y); g.rotate(a); g.fillStyle = ['#e0b95c', '#d3a84a', '#eccb76'][i % 3]; g.fillRect(0, -wd / 2, L, wd); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, -wd / 2, L, 3); g.restore(); }
    g.fillStyle = 'rgba(255,255,255,0.88)'; g.fillRect(110, h - 96, w - 220, 70); g.font = 'bold 50px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#2f6fc4'; g.fillText('воздух', w / 2, h - 44); }).t;
  const lensG = new THREE.Group(); lensG.position.set(...T.lens); scene.add(lensG);
  const lensF = new THREE.Mesh(new THREE.CircleGeometry(0.45, 40), new THREE.MeshBasicMaterial({map: lensTex})); lensF.renderOrder = 13; lensG.add(lensF);
  const lensR = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.52, 40), new THREE.MeshBasicMaterial({color: '#3a3f4c'})); lensR.position.z = 0.01; lensR.renderOrder = 14; lensG.add(lensR);

  // ── огонь: языки пламени (конусы), мерцают по t
  const flameMats = ['#ffd25a', '#ff9a2e', '#f2622a'].map((c) => new THREE.MeshBasicMaterial({color: c, transparent: true, opacity: 0.9, depthWrite: false, side: DS}));
  const mkFire = (n, seed) => { const g = new THREE.Group(); scene.add(g); const r = rnd(seed), L = [];
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.3 + r() * 0.18, 0.6 + r() * 0.5, 7, 1, true), flameMats[i % 3]); m.renderOrder = 15 + (2 - (i % 3)); m.position.set((r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.7); g.add(m); L.push({m, ph: r() * 6, h: m.geometry.parameters.height}); }
    return {g, L}; };
  // рыхлая куча соломы и её огонь
  const HX = -6.3, HZ = 1.3;
  const heap = add(blob(0.75, 44, 0.25, 1.6, 1.3, 0.6, 1.1), 'x', HX, 0.3, HZ, {material: strawM});
  const straws = []; { const r = rnd(21); for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = 0.7 + r() * 0.5; const m = box(0.5 + r() * 0.4, 0.025, 0.025, 'logEnd', HX + Math.cos(a) * d, 0.05, HZ + Math.sin(a) * d * 0.8, {r: 0.005, cast: false}); m.rotation.y = r() * 3; straws.push(m); } }
  const ash = add(blob(0.6, 45, 0.2, 1.6, 1.3, 0.25, 1.1), 'ashC', HX, 0.02, HZ, {cast: false});
  const hFire = mkFire(14, 71); hFire.g.position.set(HX, 0.3, HZ);
  // горелка на треноге, баллон, пламя вбок в стену
  const BRX = -4.45, BRY = 1.4, BRZ = -1.0;
  for (const a of [0, 2.1, 4.2]) { const m = cyl(0.018, 0.018, 1.5, 'stand', BRX - 0.15 + Math.cos(a) * 0.32, 0.68, BRZ + Math.sin(a) * 0.32, {seg: 5}); m.rotation.set(Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22); }
  cyl(0.06, 0.07, 0.5, 'iron', BRX, BRY, BRZ, {seg: 10, rot: [0, 0, Math.PI / 2]}); cyl(0.09, 0.06, 0.14, 'metal', BRX + 0.3, BRY, BRZ, {seg: 10, rot: [0, 0, Math.PI / 2]});
  cyl(0.17, 0.17, 0.62, 'gasR', BRX - 0.8, 0.33, BRZ + 0.6, {seg: 14}); add(new THREE.SphereGeometry(0.17, 12, 6, 0, 6.3, 0, 1.6), 'gasR', BRX - 0.8, 0.64, BRZ + 0.6, {});
  K.tube([[BRX - 0.8, 0.8, BRZ + 0.6], [BRX - 0.7, 1.0, BRZ + 0.3], [BRX - 0.35, BRY, BRZ]], 0.015, 'iron', {n: 12, rs: 5});
  const bFire = new THREE.Group(); bFire.position.set(BRX + 0.38, BRY, BRZ); scene.add(bFire);
  const bCones = [['#7fb6ff', 0.09, 0.9, 20], ['#ffb347', 0.17, 1.12, 19], ['#f26a2a', 0.24, 1.18, 18]].map(([c, r, L, ro]) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, L, 10, 1, true), new THREE.MeshBasicMaterial({color: c, transparent: true, opacity: 0.85, depthWrite: false, side: DS}));
    m.geometry.translate(0, -L / 2, 0); m.rotation.z = Math.PI / 2; m.renderOrder = ro; bFire.add(m); return {m, L}; });
  // часы испытания
  const clk = canvasTex(320, 200, () => {}); const clkG = new THREE.Group(); clkG.position.set(...T.clock); clkG.rotation.y = -0.35; scene.add(clkG);
  box(0.95, 0.62, 0.05, 'woodDark', 0, 0, -0.04, {parent: clkG, r: 0.02}); cyl(0.03, 0.03, 1.9, 'stand', 0, -1.2, -0.06, {parent: clkG, seg: 5});
  const clkF = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.54), new THREE.MeshBasicMaterial({map: clk.t})); clkF.renderOrder = 8; clkG.add(clkF);
  let clkLast = null; const clkDraw = (mins) => { const v = Math.round(mins); if (v === clkLast) return; clkLast = v; const g = clk.c.getContext('2d'); g.fillStyle = '#1f232b'; g.fillRect(0, 0, 320, 200);
    g.font = 'bold 120px monospace'; g.textAlign = 'center'; g.fillStyle = v >= 120 ? '#7ee07a' : '#ffb347'; g.fillText(`${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`, 160, 140); clk.t.needsUpdate = true; };
  // пятно копоти на штукатурке и обугленный край на торце
  const spotTex = canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(128, 128, 10, 128, 128, 126); gr.addColorStop(0, 'rgba(25,18,14,0.95)'); gr.addColorStop(0.55, 'rgba(45,32,24,0.75)'); gr.addColorStop(1, 'rgba(60,45,35,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }).t;
  const spot = new THREE.Mesh(new THREE.CircleGeometry(0.6, 32), new THREE.MeshBasicMaterial({map: spotTex, transparent: true, depthWrite: false}));
  spot.position.set(-XO - 0.095, BRY, BRZ); spot.rotation.y = -Math.PI / 2; spot.renderOrder = 9; scene.add(spot);
  const edgeTex = canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(20,14,10,0.98)'); gr.addColorStop(0.55, 'rgba(40,26,16,0.92)'); gr.addColorStop(0.75, 'rgba(230,110,40,0.85)'); gr.addColorStop(1, 'rgba(120,70,30,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }).t;
  const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.9), new THREE.MeshBasicMaterial({map: edgeTex, transparent: true, depthWrite: false}));
  edge.geometry.translate(0.08, 0, 0); edge.position.set(-XO - 0.075, BRY + 0.05, 0.02); edge.renderOrder = 9; scene.add(edge);
  // сырость: тёмные разводы внизу стены (снаружи и на торце), капли с крыши
  const wetTex = canvasTex(256, 128, (g, w, h) => { const r = rnd(33); for (let i = 0; i < 60; i++) { const x = r() * w, y = h * 0.35 + r() * h * 0.65, rr = 10 + r() * 26; const gr = g.createRadialGradient(x, y, 1, x, y, rr); gr.addColorStop(0, 'rgba(58,66,48,0.55)'); gr.addColorStop(1, 'rgba(58,66,48,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr); }
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(60,62,50,0)'); gr.addColorStop(0.5, 'rgba(60,62,50,0.35)'); gr.addColorStop(1, 'rgba(50,52,40,0.7)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }).t;
  const wetM = new THREE.MeshBasicMaterial({map: wetTex, transparent: true, depthWrite: false, opacity: 0});
  const wetCut = new THREE.Mesh(new THREE.PlaneGeometry(WT + 0.1, 0.62), wetM); wetCut.position.set(-XO + WT / 2 - 0.05, Y0 + 0.31, 0.02); wetCut.renderOrder = 9; scene.add(wetCut);
  const wetOut = new THREE.Mesh(new THREE.PlaneGeometry(-ZB - 0.3, 0.62), wetM); wetOut.position.set(-XO - 0.095, Y0 + 0.31, ZB / 2); wetOut.rotation.y = -Math.PI / 2; wetOut.renderOrder = 9; scene.add(wetOut);
  const dropM = new THREE.MeshBasicMaterial({color: '#9fd0f2', transparent: true, opacity: 0.9, depthWrite: false});
  const drops = []; for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), dropM); m.scale.y = 1.6; m.renderOrder = 10; scene.add(m); drops.push({m, z: -0.4 - i * 0.55, ph: (i * 0.37) % 1}); }

  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    csmoke(t, 0.8); nsmoke(t, 0.9);
    const ps = sm(cl(q.plaster ?? 1)); plasters.forEach((m) => { m.visible = ps > 0.01; m.scale.y = Math.max(0.001, ps); });
    const th = sm(cl(q.therm ?? 0)); for (const b of [tOut, tIn]) { b.g.visible = th > 0.02; b.g.scale.setScalar(Math.max(0.01, th)); }
    tOut.draw(q.tOut ?? -20); tIn.draw(q.tIn ?? 20);
    const lk = cl(q.leak ?? 0); arrows.forEach(({a, b}, i) => { const v = sm(lk * 1.4 - (i % 2) * 0.2); a.visible = b.visible = v > 0.02; a.scale.set(Math.max(0.01, v), 1, 1); b.scale.set(Math.max(0.01, sm(cl(v * 1.6 - 0.6))), 1, 1); b.visible = v > 0.4; });
    const ln = sm(cl(q.lens ?? 0)); lensG.visible = ln > 0.02; lensG.scale.setScalar(Math.max(0.01, ln));
    // кирпич: появляется рядами снизу (brick), толщина bw
    const br = cl(q.brick ?? 0), bw = bwOf(cl(q.bw ?? 0));
    brickG.visible = br > 0.01; bBody.scale.set(bw, Math.max(0.001, sm(br)), 1); bFront.scale.set(bw, Math.max(0.001, sm(br)), 1);
    bPl.scale.x = bw + 0.2; bPl.position.x = BX0 + bw / 2;
    brickTex.repeat.set(bw / 0.5, (YT - Y0) / 0.26); brickTex2.repeat.set(bw / 0.5, (YT - Y0) / 0.26);
    tape.scale.x = bw; tick1.position.set(BX0 + bw, YT + 0.12, 0.06); tape.visible = tick0.visible = tick1.visible = br > 0.95;
    // куча: вспыхивает и сгорает
    const hp = cl(q.heap ?? 0), burn = sm(cl(hp * 1.25));
    heap.visible = burn < 0.98; heap.scale.set(1, Math.max(0.02, 1 - burn * 0.95), 1); straws.forEach((m, i) => { m.visible = burn < 0.3 + (i % 5) * 0.12; });
    ash.visible = hp > 0.35; ash.scale.setScalar(Math.max(0.01, sm(cl((hp - 0.35) / 0.4))));
    const hf = Math.sin(Math.PI * cl(hp * 1.15)) ** 0.6 * (hp < 0.87 ? 1 : 0); hFire.g.visible = hf > 0.02;
    hFire.L.forEach(({m, ph, h}, i) => { const f = 0.75 + 0.25 * Math.sin(t * 15 + ph * 3) + 0.1 * Math.sin(t * 23 + ph); m.scale.set(hf * (0.9 + 0.2 * Math.sin(t * 9 + ph)), hf * f * 1.4, hf * (0.9 + 0.2 * Math.sin(t * 9 + ph))); m.position.y = h * hf * f * 0.7; });
    // горелка
    const fl = cl(q.flame ?? 0); bFire.visible = fl > 0.02;
    bCones.forEach(({m}, i) => { const f = 0.9 + 0.1 * Math.sin(t * 21 + i * 2); m.scale.set(Math.max(0.01, fl), Math.max(0.01, fl * f), Math.max(0.01, fl)); });
    clkDraw(q.clock ?? 0); clkG.visible = fl > 0.02 || (q.clock ?? 0) > 0;
    const sp = sm(cl(q.spot ?? 0)); spot.visible = sp > 0.01; spot.scale.setScalar(Math.max(0.01, 0.3 + 0.7 * sp)); spot.material.opacity = sp;
    const ed = sm(cl(q.edge ?? 0)); edge.visible = ed > 0.01; edge.material.opacity = ed; edge.scale.x = Math.max(0.01, 0.3 + 0.7 * ed);
    const wt = sm(cl(q.wet ?? 0)); wetM.opacity = wt; wetCut.visible = wetOut.visible = wt > 0.01;
    drops.forEach(({m, z, ph}) => { const u = ((t * 0.9 + ph) % 1 + 1) % 1; m.visible = wt > 0.05; m.position.set(-eaveX - 0.02, eaveY - 0.05 - u * (eaveY - 0.1), z); });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
