// @ts-nocheck
// Мир «Песочная батарея» (23.12, «ШТА?!»). 1 ед. = 1 м. Структура — как gazgolder.ts (постоянный разрез по z=0, передней половины нет).
// В центре стальной бак Ø 15 м, 13 м: утеплитель, внутри каменная крошка (лицо среза — сетка с цветом жара), четыре трубы
// с горячим воздухом, коллектор сверху. Справа — машинный домик в разрезе (спираль, вентилятор, теплообменник), от него
// под землёй в траншее две трубы теплосети к городку (дома со снегом). Слева — старая котельная на мазуте с трубой и баком,
// сзади на холмах — ветряки, к домику идёт линия электропередачи с бусинами тока. Зима, снег.
// q: t, heat (жар крошки 0..1), wind (скорость ветряков 0..1), elec (ток по линии 0..1), pow (спираль 0..1), air (воздух в трубах 0..1),
//    dh (вода в теплосеть 0..1), ins (подсветка утеплителя 0..1), dim (размер 13 м 0..1), smk (дым котельной 0..1)
import * as THREE from 'three';
import {makeKit, cutFace, hills, ground, house, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 0.5;
const cl = (v) => Math.min(1, Math.max(0, v));
export function S(x, z) {
  return 1.0 * sm((-z - 30) / 18) * (0.6 + 0.4 * Math.sin(x * 0.07)) + 0.04 * Math.sin(x * 0.6 + z * 0.4) * sm((-z - 10) / 4);
}
const BOT = -30;
const B = [(x) => S(x, 0), (x) => -0.35, (x) => -1.3 - 0.1 * Math.sin(x * 0.3), (x) => -3.6 + 0.25 * Math.sin(x * 0.17 + 1), (x) => -9 + 0.4 * Math.sin(x * 0.21 + 2), () => BOT];
const LAYERS = ['snowF', 'soil', 'loam', 'clay', 'rock'];
const R0 = 7.5, RI = 6.95, RS = 6.85, H0 = 0.6, HT = 13, SY = 11.6;   // бак: наружный радиус, утеплитель, сталь, пол, верх стенки, верх крошки
const PX = [-4.5, -1.5, 1.5, 4.5], PY0 = 1.2, PY1 = 12.2;              // трубы
const UX0 = 9.6, UX1 = 15.6, UH = 4.4, UZ0 = -0.4, UZ1 = -4.6;        // машинный домик
const TX0 = 14.3, TX1 = 42;                                            // траншея

export const T = {
  silo: [-3.5, 13.6, -4], sand: [-3, 3.6, 0.05], pipe: [-1.5, 7.5, 0.2], insul: [-7.2, 6, 0.05], top: [0, 12.2, 0.2],
  coil: [10.9, 2.2, -2.2], fan: [12.8, 2.2, -2.4], hx: [14.6, 2.8, -1.4], trench: [26, -1.0, -0.3], houses: [24, 3.5, -9],
  turbine: [-27, 30, -52], boiler: [-26, 6, -14], oil: [-33, 3.6, -9], gauge: [-8.7, 10, 0.4], cable: [-14, 7.6, -10], dim: [8.5, 7, 0.3],
};
export const CAMS = {
  wide: {pos: [8, 16, 44], look: [3, 8.5, -4], fov: 50},
  cut: {pos: [0, 10, 37], look: [0, 9, 0], fov: 46},
  cutHi: {pos: [1, 10, 33], look: [0, 7.5, 0], fov: 46},
  pipes: {pos: [-1.5, 8, 21], look: [-1.5, 7, 0], fov: 44},
  sand: {pos: [-3, 5, 12], look: [-3, 4.5, 0], fov: 42},
  unit: {pos: [12.5, 3.4, 13], look: [12.4, 2.4, -2], fov: 44},
  wind: {pos: [-6, 9, 34], look: [-24, 12, -40], fov: 50},
  trench: {pos: [22, 2.6, 16], look: [24, 0.8, -6], fov: 50},
  town: {pos: [20, 9, 30], look: [27, 2.5, -12], fov: 52},
  boiler: {pos: [-14, 8, 24], look: [-25, 5, -10], fov: 50},
  gauge: {pos: [-5, 8, 22], look: [-5, 7, 0], fov: 46},
  choice: {pos: [6, 19, 56], look: [6, 7.5, -10], fov: 56},
  cover: {pos: [4, 8, 34], look: [1, 7, -1], fov: 46},
};
export const ORBITS = {
  hook: {c: [0, 9.5, -1], r: [44, 34], h: [9, 0.5], a: [-50, -12], fov: 44},
  mid: {c: [0, 9, -1], r: [34, 34], h: [1.5, 3.5], a: [34, -10], fov: 44},
  fin: {c: [0, 9.5, -1], r: [34, 44], h: [0.5, 9], a: [-12, -50], fov: 44},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 110; scene.fog.far = 320; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -50; c.right = 50; c.top = 50; c.bottom = -50; c.far = 200; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, {grass: '#eef2f7', snowF: '#f2f6fb', soil: '#5e4232', loam: '#86603f', clay: '#b07a52', rock: '#75695c',
    hillMid: '#e6edf4', hillFar: '#d9e3ee', shell: '#c3cbd1', shellC: '#7f8a93', insul: '#e8c95a', steel: '#6d7780', pipeS: '#7d858c',
    duct: '#9aa4ac', unitW: '#dfe3e6', unitR: '#4a5058', coilC: '#5a3a2a', hxC: '#6f8494', supply: '#c8503a', ret: '#4f7fb8', elecB: '#ffd23a',
    airB: '#ff8c3a', hotW: '#e85a3a', coldW: '#5a9be0', brickB: '#9b5a44', oil: '#4e6650', tower: '#f2f2ee', wallR: '#a8452f', wallY: '#e3c27a',
    wallB: '#9fb6c4', board: '#fbf6ec', gaugeF: '#e0523a', lvl: '#f2c230', post: '#6b5a48'});
  const {add, box, cyl, pipe, fir, tree, cloud, blob, smoke, M} = K;
  const DS = {side: THREE.DoubleSide};

  // ── срез земли (дыры: плита бака, траншея теплосети) и поверхность
  cutFace(K, LAYERS, (k, x) => B[k](x), -70, 70, [{x0: -8.05, x1: 8.05, y0: -0.42, y1: 2}, {x0: TX0, x1: TX1, y0: -1.8, y1: -0.5}]);
  ground(K, S, 'grass', -70, 70, -62, 1.0);
  hills(K, 'hillMid', -60, -100, (x, z) => S(x, -60) - 0.3 + 7 * sm((-z - 60) / 26) * (0.55 + 0.45 * Math.sin(x * 0.05 + 0.8)) + 0.8 * vnoise(x * 0.12, 0, z * 0.12), 3);
  hills(K, 'hillFar', -96, -190, (x, z) => 5 + 18 * sm((-z - 96) / 60) * (0.55 + 0.45 * Math.sin(x * 0.04 + 2.5)) + 1.6 * vnoise(x * 0.07, 3, z * 0.07), 5);
  { const r = rnd(5); for (let n = 0, i = 0; i < 300 && n < 26; i++) { const x = lerp(-40, 44, r()), y = lerp(-6.5, -1.9, r()), rr = 0.12 + r() * 0.18;
    if (Math.abs(x) < 8.6) continue; add(blob(rr, n * 3 + 1, 0.25, 1.3, 1.3, 0.8, 0.5), 'stone', x, y, 0.03, {cast: false, rot: [0, 0, r() * 3]}); n++; } }

  const half = (r, h, role, x, y, z, seg = 48, o = {}) => cyl(r, r, h, role, x, y, z, Object.assign({open: true, ts: Math.PI / 2, tl: Math.PI, seg, mat: DS}, o));
  const halfDisc = (r, role, x, y, z, seg = 48, o = {}) => { const g = new THREE.CircleGeometry(r, seg, 0, Math.PI); g.rotateX(-Math.PI / 2); return add(g, role, x, y, z, Object.assign({cast: false, mat: DS}, o)); };

  // ── плита
  half(R0 + 0.5, 1.0, 'concrete', 0, 0.1, 0, 48, {open: false});
  box(2 * (R0 + 0.5), 1.0, 0.06, 'concreteCut', 0, 0.1, -0.03, {r: 0.005, cast: false});
  halfDisc(RS, 'steel', 0, H0 + 0.02, 0);

  // ── бак: наружная обшивка, рёбра, утеплитель, внутренняя сталь
  half(R0, HT - H0, 'shell', 0, (HT + H0) / 2, 0);
  for (let k = 1; k < 12; k++) { const a = Math.PI * k / 12; box(0.16, HT - H0, 0.2, 'shellC', Math.cos(a) * (R0 + 0.08), (HT + H0) / 2, -Math.sin(a) * (R0 + 0.08), {r: 0.02, rot: [0, a, 0]}); }
  for (const y of [4.6, 8.6]) add(new THREE.TorusGeometry(R0 + 0.06, 0.08, 5, 48, Math.PI).rotateX(-Math.PI / 2), 'shellC', 0, y, 0, {cast: false});
  half(RI, HT - H0, 'insul', 0, (HT + H0) / 2, 0);
  half(RS, HT - H0, 'steel', 0, (HT + H0) / 2, 0);
  const insM = new THREE.MeshStandardMaterial({color: '#e8c95a', roughness: 1, flatShading: true, emissive: new THREE.Color('#f2c230'), emissiveIntensity: 0});
  for (const s of [-1, 1]) {
    box(R0 - RI, HT - H0, 0.06, 'shellC', s * (RI + (R0 - RI) / 2), (HT + H0) / 2, -0.03, {r: 0.005, cast: false, material: insM});
    box(RI - RS, HT - H0, 0.06, 'steel', s * (RS + (RI - RS) / 2), (HT + H0) / 2, -0.03, {r: 0.003, cast: false});
    box(0.08, HT - H0, 0.07, 'shellC', s * (R0 - 0.02), (HT + H0) / 2, -0.03, {r: 0.005, cast: false});
  }
  // крыша-конус + срез
  cyl(0.8, R0 + 0.1, 1.6, 'shell', 0, HT + 0.8, 0, {open: true, ts: Math.PI / 2, tl: Math.PI, seg: 48, mat: DS});
  { const sh = new THREE.Shape(); sh.moveTo(-R0 - 0.1, 0); sh.lineTo(R0 + 0.1, 0); sh.lineTo(0.8, 1.6); sh.lineTo(-0.8, 1.6); sh.closePath();
    const hole = new THREE.Path(); hole.moveTo(-R0 + 0.35, 0.12); hole.lineTo(R0 - 0.35, 0.12); hole.lineTo(0.62, 1.42); hole.lineTo(-0.62, 1.42); hole.closePath(); sh.holes.push(hole);
    add(new THREE.ShapeGeometry(sh), 'shellC', 0, HT, 0.0, {cast: false, mat: DS}); }
  cyl(0.8, 0.8, 0.5, 'shellC', 0, HT + 1.85, -0.4, {seg: 14});
  box(2 * R0 + 0.2, 0.14, 0.08, 'shellC', 0, HT, -0.04, {r: 0.01, cast: false});
  // лестница и площадка у бака
  for (const x of [-R0 - 0.55, -R0 - 1.15]) box(0.07, HT, 0.07, 'shellC', x, HT / 2 + 0.6, -1.4, {r: 0.01});
  for (let y = 1; y < HT; y += 0.55) box(0.66, 0.05, 0.05, 'shellC', -R0 - 0.85, y, -1.4, {r: 0.01, cast: false});

  // ── каменная крошка: лицо среза — сетка с цветом жара + свечение поверх, верх — полудиск
  const GW = 2 * RS, GH = SY - H0, NX = 56, NY = 46;
  const sG = new THREE.PlaneGeometry(GW, GH, NX, NY); const sP = sG.attributes.position, nV = sP.count;
  const sC = new Float32Array(nV * 3), gC = new Float32Array(nV * 3), dn = new Float32Array(nV), jit = new Float32Array(nV);
  for (let i = 0; i < nV; i++) { const x = sP.getX(i), y = sP.getY(i) + H0 + GH / 2; let d = 9; for (const px of PX) d = Math.min(d, Math.abs(x - px));
    dn[i] = cl(d / 1.5) * 0.75 + 0.25 * (Math.abs(x) > 4.5 ? cl((Math.abs(x) - 4.5) / 2.3) : 0);
    jit[i] = (hash3(i % (NX + 1), Math.floor(i / (NX + 1)), 7) - 0.5) * 0.07 + (vnoise(x * 0.9, y * 0.9, 1) - 0.5) * 0.08; }
  sG.setAttribute('color', new THREE.BufferAttribute(sC, 3));
  const peb = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, 512, 512); const r = rnd(77);
    for (let i = 0; i < 900; i++) { const px = r() * 512, py = r() * 512, rr = 5 + r() * 11, l = Math.round(196 + r() * 59); x.fillStyle = `rgb(${l},${l},${l})`; x.beginPath(); x.ellipse(px, py, rr, rr * (0.6 + r() * 0.4), r() * 3, 0, Math.PI * 2); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 4); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const sandMesh = new THREE.Mesh(sG, new THREE.MeshStandardMaterial({vertexColors: true, map: peb, roughness: 1, side: THREE.DoubleSide})); sandMesh.position.set(0, H0 + GH / 2, 0); sandMesh.receiveShadow = true; scene.add(sandMesh);
  const gG = sG.clone(); gG.setAttribute('color', new THREE.BufferAttribute(gC, 3));
  const glow = new THREE.Mesh(gG, new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false})); glow.position.set(0, H0 + GH / 2, 0.03); glow.renderOrder = 4; scene.add(glow);
  const topM = new THREE.MeshStandardMaterial({color: '#b6ab97', roughness: 1, flatShading: true, side: THREE.DoubleSide, emissive: new THREE.Color('#e8642c'), emissiveIntensity: 0});
  { const g = new THREE.CircleGeometry(RS - 0.02, 48, 0, Math.PI); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, topM); m.position.y = SY; scene.add(m); }
  // камешки-крупинки на верхушке
  { const r = rnd(9); for (let n = 0; n < 40; n++) { const a = r() * Math.PI, rr = r() * (RS - 0.6); add(blob(0.12 + r() * 0.1, n, 0.3, 1.3, 1.2, 0.6, 1.0, 0), 'stone', Math.cos(a) * rr, SY + 0.04, -Math.sin(a) * rr - 0.2, {cast: false}); } }
  const COLD = new THREE.Color('#b6ab97'), WARM = new THREE.Color('#d08a52'), HOT = new THREE.Color('#cc5230'), GLW = new THREE.Color('#ff6a20'), tc = new THREE.Color();

  // ── трубы воздуха в крошке, коллекторы, воздуховоды
  const pipeM = new THREE.MeshStandardMaterial({color: '#7d858c', roughness: 0.6, metalness: 0.3, flatShading: true, emissive: new THREE.Color('#ff6a20'), emissiveIntensity: 0});
  for (const x of PX) cyl(0.2, 0.2, PY1 - PY0, 'pipeS', x, (PY0 + PY1) / 2, 0, {seg: 12, material: pipeM});
  pipe([[PX[0], PY1, 0], [PX[3], PY1, 0]], 0.24, 'pipeS', {material: pipeM});
  pipe([[PX[0], PY0, 0], [6.3, PY0, 0], [6.3, PY0, -2.4], [UX0 + 0.2, PY0, -2.4]], 0.24, 'pipeS', {bend: 0.5, material: pipeM});
  const duct = pipe([[11, UH, -2.4], [11, 15.8, -2.4], [3, 15.8, -2.4], [3, PY1, -2.4], [3, PY1, 0]], 0.42, 'duct', {bend: 0.9});
  for (const x of [5, 8]) box(0.12, 15.8 - HT - 0.8, 0.12, 'shellC', x, HT + (15.8 - HT) / 2, -2.4, {r: 0.01});
  const bGeo = new THREE.IcosahedronGeometry(0.13, 0);
  const airMat = new THREE.MeshStandardMaterial({color: '#ff8c3a', emissive: new THREE.Color('#ff8c3a'), emissiveIntensity: 0.9, flatShading: true});
  const airB = []; PX.forEach((x, k) => { for (let i = 0; i < 9; i++) airB.push({m: add(bGeo, 'airB', x, 0, 0.24, {material: airMat, cast: false}), k, i}); });
  for (let i = 0; i < 10; i++) airB.push({m: add(bGeo, 'airB', 0, PY1, 0.28, {material: airMat, cast: false}), k: -1, i});

  // ── машинный домик в разрезе
  box(UX1 - UX0, 0.2, UZ0 - UZ1, 'concrete', (UX0 + UX1) / 2, 0.1, (UZ0 + UZ1) / 2, {r: 0.02});
  box(UX1 - UX0, UH, 0.2, 'unitW', (UX0 + UX1) / 2, UH / 2, UZ1 + 0.1, {r: 0.02});
  for (const x of [UX0 + 0.1, UX1 - 0.1]) box(0.2, UH, UZ0 - UZ1, 'unitW', x, UH / 2, (UZ0 + UZ1) / 2, {r: 0.02});
  box(UX1 - UX0 + 0.4, 0.25, UZ0 - UZ1 + 0.4, 'unitR', (UX0 + UX1) / 2, UH + 0.12, (UZ0 + UZ1) / 2, {r: 0.03});
  box(UX1 - UX0 + 0.2, 0.12, UZ0 - UZ1 + 0.2, 'snow', (UX0 + UX1) / 2, UH + 0.31, (UZ0 + UZ1) / 2, {r: 0.04, cast: false});
  for (const x of [UX0 + 0.1, UX1 - 0.1]) box(0.24, UH, 0.24, 'unitR', x, UH / 2, UZ0, {r: 0.02});
  box(UX1 - UX0, 0.3, 0.24, 'unitR', (UX0 + UX1) / 2, UH - 0.15, UZ0, {r: 0.02});
  // спираль
  const coilM = new THREE.MeshStandardMaterial({color: '#5a3a2a', roughness: 0.7, flatShading: true, emissive: new THREE.Color('#ff5a1a'), emissiveIntensity: 0});
  { const pts = []; for (let i = 0; i <= 120; i++) { const u = i / 120, a = u * Math.PI * 2 * 9; pts.push(new THREE.Vector3(10.9 + 0.45 * Math.cos(a), 0.9 + u * 2.6, -2.2 + 0.45 * Math.sin(a))); }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 240, 0.06, 5), 'coilC', 0, 0, 0, {material: coilM, cast: false});
    box(1.4, 0.2, 1.4, 'unitR', 10.9, 0.75, -2.2, {r: 0.02}); box(1.4, 0.2, 1.4, 'unitR', 10.9, 3.65, -2.2, {r: 0.02}); }
  // вентилятор
  const fan = new THREE.Group(); fan.position.set(12.8, 2.2, -2.3); scene.add(fan);
  add(new THREE.TorusGeometry(1.0, 0.1, 6, 28), 'unitR', 12.8, 2.2, -2.35, {cast: false});
  cyl(0.18, 0.18, 0.3, 'unitR', 0, 0, 0, {parent: fan, seg: 12, rot: [Math.PI / 2, 0, 0]});
  for (let k = 0; k < 5; k++) { const bl = box(0.82, 0.3, 0.05, 'duct', 0, 0, 0, {parent: fan, r: 0.02, cast: false}); bl.geometry.translate(0.5, 0, 0); bl.rotation.set(0.3, 0, k * Math.PI * 2 / 5); }
  // теплообменник
  box(1.3, 2.6, 2.2, 'hxC', 14.6, 1.6, -2.4, {r: 0.05});
  for (let i = 0; i < 6; i++) box(1.34, 0.08, 2.24, 'shellC', 14.6, 0.6 + i * 0.4, -2.4, {r: 0.01, cast: false});
  // тумблер-табло тока на стене
  const lampM = new THREE.MeshStandardMaterial({color: '#ffd23a', emissive: new THREE.Color('#ffd23a'), emissiveIntensity: 0, flatShading: true});
  box(0.5, 0.5, 0.06, 'board', 12.8, 3.7, UZ1 + 0.24, {r: 0.02}); add(new THREE.SphereGeometry(0.14, 10, 8), 'elecB', 12.8, 3.7, UZ1 + 0.32, {material: lampM, cast: false});

  // ── траншея теплосети: бетонный короб, две трубы, стояки в домик
  box(TX1 - TX0, 0.12, 1.3, 'concrete', (TX0 + TX1) / 2, -0.56, -0.65, {r: 0.01, cast: false});
  box(TX1 - TX0, 0.12, 1.3, 'concrete', (TX0 + TX1) / 2, -1.74, -0.65, {r: 0.01, cast: false});
  box(TX1 - TX0, 1.3, 0.12, 'concreteCut', (TX0 + TX1) / 2, -1.15, -1.3, {r: 0.01, cast: false});
  box(0.12, 1.3, 1.3, 'concrete', TX1, -1.15, -0.65, {r: 0.01, cast: false});
  const sup = pipe([[15.0, 1.4, -1.4], [15.0, -0.95, -1.4], [15.0, -0.95, -0.6], [TX1 - 0.2, -0.95, -0.6]], 0.17, 'supply', {bend: 0.3});
  const ret = pipe([[TX1 - 0.2, -1.4, -0.6], [14.6, -1.4, -0.6], [14.6, -1.4, -1.0], [14.6, 0.4, -1.0], [14.6, 0.4, -1.4]], 0.17, 'ret', {bend: 0.3});
  for (let x = TX0 + 1; x < TX1; x += 2.5) box(0.12, 0.62, 0.5, 'concrete', x, -1.42, -0.6, {r: 0.01, cast: false});
  const hotMat = new THREE.MeshStandardMaterial({color: '#ff7a3a', emissive: new THREE.Color('#ff6a2a'), emissiveIntensity: 0.7, flatShading: true});
  const coldMat = new THREE.MeshStandardMaterial({color: '#6ab0ff', emissive: new THREE.Color('#4f9be8'), emissiveIntensity: 0.5, flatShading: true});
  const dhB = []; for (let i = 0; i < 34; i++) { dhB.push({m: add(bGeo, 'airB', 0, 0, 0, {material: hotMat, cast: false}), c: sup.userData.curve, i, dir: 1}); dhB.push({m: add(bGeo, 'airB', 0, 0, 0, {material: coldMat, cast: false}), c: ret.userData.curve, i, dir: 1}); }

  // ── городок справа
  const WALLS = ['wallR', 'wallY', 'wall', 'wallR', 'wallB', 'wallY', 'wallR'];
  [[20, -12, -6], [27.5, -13, -7], [35, -12, -6], [42.5, -13, -7], [23.5, -25, -19], [31, -26, -20], [39, -25, -19]].forEach(([x, z0, z1], i) => {
    const g = new THREE.Group(); g.position.set(x, S(x, z1) - 0.1, 0); scene.add(g); house(K, 0, z0, z1, {parent: g, wall: WALLS[i], snow: true}); });
  for (let x = 17; x < 46; x += 6.5) { box(0.08, 2.2, 0.08, 'post', x, 1.1, -3.6, {r: 0.01}); box(0.26, 0.3, 0.26, 'glass', x, 2.3, -3.6, {r: 0.04, mat: {emissive: 1, win: 1, ei: 1}, cast: false}); }

  // ── старая котельная слева: корпус, труба, бак мазута
  { const RX = -26, RZ = -14;
    box(9, 5, 5.5, 'brickB', RX, 2.5, RZ, {r: 0.05}); box(9.6, 0.35, 6.1, 'unitR', RX, 5.15, RZ, {r: 0.05}); box(9.2, 0.14, 5.7, 'snow', RX, 5.4, RZ, {r: 0.04, cast: false});
    for (let i = 0; i < 4; i++) box(1.1, 1.6, 0.08, 'glass', RX - 3.2 + i * 2.1, 3.0, RZ + 2.78, {mat: {emissive: 1, win: 1, ei: 0.5}, cast: false});
    box(1.8, 2.5, 0.08, 'door', RX + 3.4, 1.25, RZ + 2.78, {cast: false});
    cyl(0.7, 0.95, 16, 'brickB', RX + 2.5, 8, RZ - 3.5, {seg: 14}); cyl(0.8, 0.8, 0.35, 'unitR', RX + 2.5, 16.1, RZ - 3.5, {seg: 14});
    cyl(2.4, 2.4, 4.0, 'oil', -33, 2.0, -9, {seg: 24}); cyl(2.5, 2.5, 0.2, 'unitR', -33, 4.1, -9, {seg: 24}); cyl(2.3, 2.3, 0.1, 'snow', -33, 4.25, -9, {seg: 24, cast: false});
    pipe([[-30.6, 0.8, -9], [-28.5, 0.8, -9], [-28.5, 0.8, -11.2]], 0.14, 'metal'); }
  const bSmoke = smoke(-23.5, 16.4, -17.5, 7, 2.0), bSmoke2 = smoke(-23.0, 16.4, -17.5, 5, 1.5);

  // ── ветряки на холмах и линия к домику
  const rotors = [];
  for (const [x, z, s] of [[-46, -52, 1], [-28, -58, 1.1], [-10, -64, 1], [-60, -68, 0.95]]) { const y0 = S(x, z) - 0.2, hh = 26 * s;
    cyl(0.45 * s, 0.9 * s, hh, 'tower', x, y0 + hh / 2, z, {seg: 12}); box(1.0 * s, 1.0 * s, 2.6 * s, 'tower', x, y0 + hh + 0.3, z + 0.3, {r: 0.2});
    const rg = new THREE.Group(); rg.position.set(x, y0 + hh + 0.3, z + 1.8 * s); scene.add(rg);
    cyl(0.45 * s, 0.25 * s, 0.9 * s, 'tower', 0, 0, 0, {parent: rg, seg: 10, rot: [Math.PI / 2, 0, 0]});
    for (let k = 0; k < 3; k++) { const bl = box(0.9 * s, 13 * s, 0.18 * s, 'tower', 0, 0, 0, {parent: rg, r: 0.08}); bl.geometry.translate(0, 6.6 * s, 0); bl.rotation.z = k * Math.PI * 2 / 3; }
    rotors.push(rg); }
  const PL = []; for (let x = -46; x <= 9; x += 11) PL.push(x);
  for (const x of PL) { const y0 = S(x, -10); box(0.22, 8, 0.22, 'post', x, y0 + 4, -10, {r: 0.03}); box(1.8, 0.16, 0.16, 'post', x, y0 + 7.6, -10, {r: 0.02}); }
  const cPts = []; for (let i = 0; i < PL.length - 1; i++) { const a = PL[i], b = PL[i + 1]; for (let j = 0; j < 6; j++) { const u = j / 6, x = lerp(a, b, u); cPts.push([x, S(x, -10) + 7.75 - 0.9 * Math.sin(Math.PI * u), -10]); } }
  cPts.push([PL[PL.length - 1], S(9, -10) + 7.75, -10], [11.5, 6.5, -7], [12.6, UH + 0.4, UZ1 + 0.4]);
  const cable = K.tube(cPts, 0.07, 'shellC', {n: 260, rs: 5, cast: false, tension: 0.2});
  const cCurve = new THREE.CatmullRomCurve3(cPts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.2);
  const elMat = new THREE.MeshStandardMaterial({color: '#ffd23a', emissive: new THREE.Color('#ffc21a'), emissiveIntensity: 1, flatShading: true});
  const elB = []; for (let i = 0; i < 30; i++) elB.push(add(new THREE.IcosahedronGeometry(0.24, 0), 'elecB', 0, 0, 0, {material: elMat, cast: false}));

  // ── градусник-табло слева от бака и размер 13 м справа
  box(1.0, 11.6, 0.14, 'board', -8.75, 6.6, 0.25, {r: 0.05});
  const gFill = box(0.5, 1, 0.06, 'gaugeF', -8.75, 1.2, 0.36, {r: 0.01, cast: false, material: new THREE.MeshStandardMaterial({color: '#e0523a', emissive: new THREE.Color('#e0523a'), emissiveIntensity: 0.35, flatShading: true})});
  for (let i = 0; i <= 6; i++) box(0.3, 0.06, 0.05, 'shellC', -8.4, 1.2 + i * 1.75, 0.36, {r: 0.01, cast: false});
  cyl(0.45, 0.45, 0.14, 'gaugeF', -8.75, 0.85, 0.3, {seg: 16, rot: [Math.PI / 2, 0, 0]});
  const dimW = new THREE.Group(); dimW.position.set(8.5, H0, 0.4); scene.add(dimW);
  box(0.1, HT - H0 + 1.6, 0.1, 'lvl', 0, (HT - H0 + 1.6) / 2, 0, {parent: dimW, r: 0.02, cast: false});
  for (const y of [0, HT - H0 + 1.6]) box(0.6, 0.1, 0.1, 'lvl', 0, y, 0, {parent: dimW, r: 0.02, cast: false});

  // ── ели, деревья, облака
  for (const [x, z, s] of [[-12, -18, 1.6], [-15, -22, 1.9], [-9, -24, 1.7], [-38, -22, 1.8], [-44, -16, 1.6], [-50, -26, 2.0], [-18, -34, 1.7], [0, -30, 2.0], [8, -34, 1.8],
    [16, -32, 1.7], [48, -18, 1.9], [52, -28, 2.0], [46, -34, 1.7], [-30, -40, 1.8], [30, -38, 1.9], [-56, -12, 1.7], [56, -10, 1.8]]) fir(x, S(x, z) - 0.05, z, s, true);
  tree(-12, S(-12, -7) - 0.05, -7, 3.0, 1.1, 31, {bare: true, snow: true}); tree(18.5, S(18.5, -2.5) - 0.05, -2.5, 2.6, 1.0, 41, {bare: true, snow: true});
  const clouds = [cloud(sky, -18, 46, -70, 3.4, 51), cloud(sky, 16, 52, -80, 4.0, 52), cloud(sky, 40, 44, -74, 3.0, 53), cloud(sky, -42, 40, -68, 3.2, 54)];

  const animate = (q) => {
    const t = q.t ?? 0, heat = cl(q.heat ?? 0.8);
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.07 * i); });
    // крошка
    for (let i = 0; i < nV; i++) { const v = cl(heat * 1.25 + 0.05 - dn[i] * 0.7);
      if (v < 0.5) tc.copy(COLD).lerp(WARM, v * 2); else tc.copy(WARM).lerp(HOT, (v - 0.5) * 2);
      const j = 1 + jit[i]; sC[i * 3] = tc.r * j; sC[i * 3 + 1] = tc.g * j; sC[i * 3 + 2] = tc.b * j;
      const gv = Math.max(0, v - 0.7) / 0.3 * 0.22; gC[i * 3] = GLW.r * gv; gC[i * 3 + 1] = GLW.g * gv; gC[i * 3 + 2] = GLW.b * gv; }
    sG.attributes.color.needsUpdate = true; gG.attributes.color.needsUpdate = true;
    topM.emissiveIntensity = 0.35 * Math.max(0, heat - 0.5); topM.color.copy(COLD).lerp(WARM, heat * 0.7);
    pipeM.emissiveIntensity = 0.55 * sm(heat);
    // воздух
    const air = cl(q.air ?? 0);
    airB.forEach(({m, k, i}) => { if (k >= 0) { const u = ((t * 0.12 + i / 9 + k * 0.13) % 1 + 1) % 1; m.position.y = PY1 - 0.2 - u * (PY1 - PY0 - 0.4); }
      else { const u = ((t * 0.12 + i / 10) % 1 + 1) % 1; m.position.x = lerp(3, PX[0], u); }
      m.visible = air > 0.02 && (k < 0 ? i : i) / (k < 0 ? 10 : 9) < air * 1.05; });
    fan.rotation.z = -t * 9 * air;
    const pw = cl(q.pow ?? 0); coilM.emissiveIntensity = 1.4 * pw; coilM.color.set(pw > 0.3 ? '#a8442a' : '#5a3a2a'); lampM.emissiveIntensity = 1.2 * cl(q.elec ?? 0);
    // теплосеть
    const dh = cl(q.dh ?? 0);
    dhB.forEach(({m, c, i}) => { const u = ((t * 0.05 + i / 34) % 1 + 1) % 1, p = c.getPointAt(u); m.position.set(p.x, p.y, p.z + 0.22); m.visible = dh > 0.02 && i / 34 < dh * 1.05; });
    // ветер и ток
    const w = q.wind ?? 0.5; rotors.forEach((g, i) => { g.rotation.z = -(t * (0.4 + 1.6 * w) + i * 1.3); });
    const el = cl(q.elec ?? 0); elB.forEach((m, i) => { const u = ((t * 0.06 + i / 30) % 1 + 1) % 1, p = cCurve.getPointAt(u); m.position.copy(p); m.visible = el > 0.02 && i / 30 < el * 1.05; });
    // утеплитель, табло, размер
    insM.emissiveIntensity = 0.7 * sm(q.ins ?? 0);
    const gh = 0.2 + 10.3 * heat; gFill.scale.y = gh; gFill.position.y = 1.0 + gh / 2;
    const dm = sm(q.dim ?? 0); dimW.scale.y = Math.max(0.001, dm); dimW.visible = dm > 0.01;
    const sk = q.smk ?? 0; bSmoke(t, sk); bSmoke2(t + 2.5, sk);
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
