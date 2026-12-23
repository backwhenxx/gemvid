// @ts-nocheck
// Мир «Снег охлаждает больницу» (23.12, «Энциклопедия!»): Сундсвалл, 1 ед. = 1 м. Постоянный разрез по z=0 (каркас «Ледника»).
// Асфальтовая чаша 7 м (дно |x|<18, откосы до |x|=30, задний откос до z=-42), в ней гора уличного снега под щепой,
// талая вода на дне, насосная справа, трубы к больнице (холодная — синие бусины, обратная — оранжевые) и разбрызгиватель на вершине.
// Сзади — больница (7 этажей), дорога, ели на холмах. Зимой — самосвал и снежная пушка на правом краю.
// q: t, winter (0 лето .. 1 зима), snow (заполнение 0..1), chips (щепа 0..1, слева направо), melt (убыль за лето 0..1),
//    water (талая вода на дне 0..1), flow (холодная вода к больнице 0..1), ret (обратная тёплая 0..1), spray (разбрызгиватель 0..1),
//    drive (самосвал подъезжает 0..1), tip (кузов 0..1), gun (пушка 0..1), ruler (линейка 7 м 0..1),
//    lens (лупа на щепе 0..1), heat (стрелки солнца 0..1), evap (пар вверх 0..1), therm (градусник воды 0..1), tW (°C)
import * as THREE from 'three';
import {makeKit, cutFace, hills, rnd, sm, lerp, hash3, vnoise} from '../kit';

export const NEAR = 0.5;
const cl = (v) => Math.min(1, Math.max(0, v));
const DS = THREE.DoubleSide;
const BX = 16, BZ = 28, DEEP = 7;
const inB = (x, z) => Math.abs(x) <= BX + 1e-6 && -z <= BZ + 1e-6;
export const tb = (x, z) => (inB(x, z) ? -DEEP + DEEP * Math.max(cl((Math.abs(x) - 8) / 8), cl((-z - 18) / 10)) : 0);
const F = (x, z, m = 0) => 13.5 * (1 - (x / 18) ** 2 - ((z + 9) / 14) ** 2) - 1.5 - 1.8 * m;
const LAYERS = ['soil', 'loam', 'sand', 'clay', 'rock'];
const LV = [0, -0.5, -2.6, -5.2, -11, -40];
const asph = (x) => (Math.abs(x) < BX ? tb(x, 0) - 0.5 : 0);
const bound = (k, x) => (k === 0 ? asph(x) : Math.min(LV[k] + 0.12 * Math.sin(x * 0.35 + k * 1.7), asph(x)));
const HX = 0, HZ = -70; // больница
const PH = [22, -7]; // насосная

export const T = {
  snow: [-5, 1, 0.05], chips: [-6, 5.4, 0.05], water: [-4, -6.75, 0.05], asphalt: [10, -5.6, 0.05], hosp: [-8, 20, HZ + 9], town: [-30, 6, -150],
  pump: [PH[0], 3.4, PH[1]], truck: [24, 3.2, -16], gun: [18, 3.6, -24], ruler: [0.3, -3.5, 0.3], spray: [1, 12.6, -9.3], roof: [6, 25.5, HZ + 6],
  pipeH: [24.4, 1.2, -40], bottom: [0, -6.8, 0.05], top: [0, 6.6, 0.05],
};
export const CAMS = {
  c1: {pos: [0, 14, 50], look: [0, 7, -8], fov: 46},
  c1b: {pos: [0, 12, 40], look: [0, 7, -8], fov: 46},
  hosp: {pos: [2, 9, 30], look: [0, 14, -66], fov: 46},
  bowl: {pos: [0, 4, 46], look: [0, -1.5, -10], fov: 46},
  bowl2: {pos: [10, 6, 42], look: [4, -1.5, -10], fov: 46},
  truck: {pos: [-10, 15, 22], look: [15, 1, -16], fov: 46},
  gun: {pos: [-8, 16, 18], look: [13, 2.5, -23], fov: 46},
  chipsW: {pos: [8, 12, 40], look: [0, 5, -6], fov: 46},
  midS: {pos: [-34.857, 18, 44.675], look: [0, 4, -9], fov: 46},
  midE: {pos: [10.353, 10, 29.637], look: [0, 4, -9], fov: 46},
  lens: {pos: [-3.6, 8.6, 12], look: [-4.2, 8.0, 0], fov: 46},
  heat: {pos: [0, 11, 36], look: [0, 7, -4], fov: 46},
  bottom: {pos: [0, -0.5, 34], look: [0, -3.8, -2], fov: 46},
  pump: {pos: [38, 7, 14], look: [24, 1, -10], fov: 46},
  roof: {pos: [36, 32, -22], look: [6, 20, -66], fov: 46},
  spray: {pos: [16, 17, 20], look: [1, 11, -9], fov: 46},
  wide: {pos: [0, 20, 84], look: [0, 4, -14], fov: 46},
  finS: {pos: [37.313, 17, 41.515], look: [0, 7, -8], fov: 46},
  cover: {pos: [-14, 10, 34], look: [0, 4, -6], fov: 46},
};
export const ORBITS = {
  mid: {c: [0, 4, -9], r: [64, 40], h: [14, 6], a: [-33, 15], fov: 46},
  fin: {c: [0, 7, -8], r: [62, 58], h: [10, 7], a: [37, 0], fov: 46},
};

const arrowGeo = (len, w) => { const s = new THREE.Shape(), hw = w / 2, hl = w * 1.1; s.moveTo(0, -hw * 0.45); s.lineTo(len - hl, -hw * 0.45); s.lineTo(len - hl, -hw); s.lineTo(len, 0); s.lineTo(len - hl, hw); s.lineTo(len - hl, hw * 0.45); s.lineTo(0, hw * 0.45); s.closePath(); return new THREE.ShapeGeometry(s); };
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return {t, c}; };

// полоса в плоскости z: колонки по x, низ/верх задаются функциями (обновляется каждый кадр)
function strip(scene, xs, z, material, ro = 0) {
  const n = xs.length, P = new Float32Array(n * 2 * 3), N = new Float32Array(n * 2 * 3), UV = new Float32Array(n * 2 * 2), I = [];
  for (let i = 0; i < n * 2; i++) N[i * 3 + 2] = 1;
  for (let i = 0; i < n - 1; i++) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(UV, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, material); m.renderOrder = ro; m.receiveShadow = true; scene.add(m);
  const set = (lo, hi, su = 0.06, sv = 0.18) => { for (let i = 0; i < n; i++) { const x = xs[i], y0 = lo(x), y1 = Math.max(y0, hi(x));
    P.set([x, y0, z], i * 6); P.set([x, y1, z], i * 6 + 3); UV.set([x * su, y0 * sv], i * 4); UV.set([x * su, y1 * sv], i * 4 + 2); }
    g.attributes.position.needsUpdate = true; g.attributes.uv.needsUpdate = true; g.computeBoundingSphere(); };
  return {m, set};
}
// поверхность-сетка над чашей (обновляется каждый кадр)
function field(scene, material, uvs = 0.08) {
  const xs = [], zs = []; for (let x = -BX; x <= BX + 1e-6; x += 1) xs.push(x); for (let z = 0; z >= -BZ - 1e-6; z -= 1) zs.push(z); // ровно по чаше: за краем — трава (иначе совпадение плоскостей, мерцание)
  const P = new Float32Array(xs.length * zs.length * 3), UV = new Float32Array(xs.length * zs.length * 2), I = [];
  for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) UV.set([xs[i] * uvs, zs[j] * uvs], (j * xs.length + i) * 2);
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + 1, c = a + xs.length, d = c + 1; I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(UV, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; scene.add(m);
  const set = (fy) => { for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) P.set([xs[i], fy(xs[i], zs[j]), zs[j]], (j * xs.length + i) * 3);
    g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); };
  return {m, set};
}

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 140; scene.fog.far = 420; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -75; c.right = 75; c.top = 75; c.bottom = -75; c.far = 260; c.updateProjectionMatrix(); o.shadow.mapSize.set(4096, 4096); } });
  const K = makeKit(scene, {soil: '#5e4433', loam: '#8a6346', sand: '#c9a776', clay: '#a8745a', rock: '#8a8fa6', grass: '#7fae55', asphalt: '#666a71', asphaltD: '#43464c',
    snowF: '#f7f9fc', wall: '#ece4d6', roofH: '#9aa0a8', pipeC: '#3d7cc9', pipeW: '#d9773a', truckC: '#f1b52c', truckB: '#d9772e', tire: '#2a2b30', gunM: '#e6e9ee', board: '#fbf6ec',
    road: '#55595f', line: '#f2efe6', pumpW: '#c9b79a'});
  const {add, box, cyl, blob, fir, tree, cloud, M} = K;

  // ── разрез земли (слои под асфальтом) и асфальтовая полоса на срезе
  cutFace(K, LAYERS, bound, -80, 80, [], 0, 0.25);
  const xsC = []; for (let x = -BX; x <= BX + 1e-6; x += 0.25) xsC.push(x);
  strip(scene, xsC, 0, M('asphaltD', {smooth: true})).set((x) => tb(x, 0) - 0.5, (x) => tb(x, 0));
  { const r = rnd(3); for (let i = 0, n = 0; i < 500 && n < 34; i++) { const x = lerp(-40, 40, r()), y = lerp(-20, -0.8, r()), rr = 0.2 + r() * 0.45; if (y > tb(x, 0) - 1.2) continue; add(blob(rr, n, 0.25, 1.3, 1.3, 0.8, 0.5), 'stone', x, y, 0.03, {cast: false, rot: [0, 0, r() * 3]}); n++; } }

  // ── поверхность: земля вне чаши, асфальт в чаше
  const grassM = M('grass'), grassC = grassM.color.clone(), snowC = new THREE.Color('#eef2f7');
  { const xs = [], zs = []; for (let x = -160; x <= 160 + 1e-6; x += 2) xs.push(x); for (let z = 0; z >= -170 - 1e-6; z -= 2) zs.push(z);
    const P = [], I = []; for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) { const x = xs[i], z = zs[j], far = sm((Math.max(Math.abs(x) - 40, -z - 110)) / 30);
      P.push(x, far * 1.5 * vnoise(x * 0.05, 1, z * 0.05) + (j > 0 && !inB(x, z) && (Math.abs(x) > BX + 2 || -z > BZ + 2) ? (hash3(i, j, 3) - 0.5) * 0.12 : 0), z); }
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const cx = (xs[i] + xs[i + 1]) / 2, cz = (zs[j] + zs[j + 1]) / 2; if (inB(cx, cz)) continue;
      const a = j * xs.length + i, b = a + 1, c = a + xs.length, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const ng = g.toNonIndexed(); ng.computeVertexNormals();
    const m = new THREE.Mesh(ng, grassM); m.receiveShadow = true; scene.add(m); }
  field(scene, M('asphalt')).set((x, z) => tb(x, z));
  // дорога между чашей и больницей
  box(220, 0.1, 7, 'road', 0, 0.06, -45, {cast: false, r: 0.02});
  for (let x = -100; x < 100; x += 8) box(3.2, 0.04, 0.22, 'line', x, 0.13, -45, {cast: false, r: 0.01});
  const hillMs = ['hillMid', 'hillFar'].map((r) => { const m = M(r); return {m, c: m.color.clone()}; });
  hills(K, 'hillMid', -168, -230, (x, z) => 8 * sm((-z - 168) / 40) * (0.55 + 0.45 * Math.sin(x * 0.04 + 0.8)) + 1.5 * vnoise(x * 0.08, 0, z * 0.08), 4);
  hills(K, 'hillFar', -225, -330, (x, z) => 8 + 34 * sm((-z - 225) / 80) * (0.55 + 0.45 * Math.sin(x * 0.025 + 2.5)) + 3 * vnoise(x * 0.04, 3, z * 0.04), 8);

  // ── снег: верх-сетка, срез, щепа, талая вода
  const snowTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e6f1fc'; g.fillRect(0, 0, w, h); const r = rnd(41);
    for (let i = 0; i < 9; i++) { g.fillStyle = i % 3 ? 'rgba(110,160,215,0.38)' : 'rgba(140,150,165,0.3)'; g.fillRect(0, i * 28 + r() * 10, w, 3 + r() * 5); }
    for (let i = 0; i < 260; i++) { g.fillStyle = ['rgba(120,130,140,0.35)', 'rgba(190,210,230,0.5)', 'rgba(255,255,255,0.9)'][i % 3]; g.fillRect(r() * w, r() * h, 2 + r() * 3, 2); } }).t;
  snowTex.wrapS = snowTex.wrapT = THREE.RepeatWrapping;
  const snowCut = new THREE.MeshStandardMaterial({map: snowTex, roughness: 1, emissive: new THREE.Color('#d8ebff'), emissiveIntensity: 0.38});
  const chipsTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#8a5d36'; g.fillRect(0, 0, w, h); const r = rnd(77);
    for (let i = 0; i < 1100; i++) { g.fillStyle = ['#6e4526', '#b07c47', '#5a3a22', '#c99a63', '#7d5a3c'][i % 5]; g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 3); g.fillRect(-4 - r() * 4, -1.5, 8 + r() * 8, 2.5 + r() * 2); g.restore(); } }).t;
  chipsTex.wrapS = chipsTex.wrapT = THREE.RepeatWrapping;
  const chipsM = new THREE.MeshStandardMaterial({map: chipsTex, roughness: 1, flatShading: true});
  const snowTop = field(scene, M('snowF', {}), 0.08), chipTop = field(scene, chipsM, 0.12);
  const snowS = strip(scene, xsC, 0, snowCut), chipS = strip(scene, xsC, 0, new THREE.MeshStandardMaterial({map: chipsTex, roughness: 1})), watS = strip(scene, xsC, 0, new THREE.MeshStandardMaterial({color: '#3f8fd8', roughness: 0.3, emissive: new THREE.Color('#2a6fc0'), emissiveIntensity: 0.35}));
  const watTop = add(new THREE.PlaneGeometry(36, 30), 'pipeC', 0, -6.6, -15, {rot: [-Math.PI / 2, 0, 0], cast: false, mat: {smooth: true}}); watTop.visible = false; // (под снегом не видна — оставлено выключенным)
  // линейка 7 м на правом откосе
  const ruler = new THREE.Group(); ruler.position.set(0, -7, 0.3); scene.add(ruler);
  const rulM = new THREE.MeshBasicMaterial({color: '#f4c430'}), rulD = new THREE.MeshBasicMaterial({color: '#2d3038'});
  const rulBar = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 1), rulM); rulBar.renderOrder = 12; ruler.add(rulBar);
  const rulTicks = []; for (let i = 0; i <= 7; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.12), rulD); m.position.set(0.3, i, 0.01); m.renderOrder = 13; ruler.add(m); rulTicks.push(m); }

  // ── градусник на срезе (вода)
  const thermo = (x, y, z, s) => { const {t, c} = canvasTex(200, 330, () => {}); const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.0), new THREE.MeshBasicMaterial({map: t})); face.renderOrder = 14; g.add(face);
    let last = null; const draw = (v) => { const r = Math.round(v); if (r === last) return; last = r; const ctx = c.getContext('2d'); ctx.fillStyle = '#fbf6ec'; ctx.fillRect(0, 0, 200, 330);
      ctx.strokeStyle = '#3a3f4c'; ctx.lineWidth = 8; ctx.strokeRect(5, 5, 190, 320);
      ctx.fillStyle = '#e8edf2'; ctx.fillRect(38, 40, 26, 230); ctx.beginPath(); ctx.arc(51, 280, 24, 0, 7); ctx.fillStyle = r >= 10 ? '#d8382e' : '#2f6fc4'; ctx.fill();
      const h = Math.max(0, Math.min(1, (r + 10) / 40)) * 220; ctx.fillRect(43, 270 - h, 16, h + 5);
      ctx.fillStyle = '#2d3038'; for (let i = 0; i <= 5; i++) ctx.fillRect(68, 50 + i * 44, 14, 4);
      ctx.font = 'bold 66px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = r >= 10 ? '#d0482e' : '#2f6fc4'; ctx.fillText((r > 0 ? '+' : '') + r + '°', 138, 190); t.needsUpdate = true; };
    return {g, draw}; };
  const tW = thermo(-4.2, -2.9, 0.12, 6);

  // ── стрелки солнца, пар, лупа щепы
  const cutG = new THREE.Group(); cutG.position.z = 0.15; scene.add(cutG);
  const hotM = new THREE.MeshBasicMaterial({color: '#f07a3c', side: DS, transparent: true, opacity: 0.92, depthWrite: false});
  const heatA = []; for (const [x, y0] of [[-4, 15], [0, 15.5], [4, 15]]) { const len = y0 - (F(x, 0) + 0.75); const m = new THREE.Mesh(arrowGeo(len, 0.9), hotM); m.position.set(x, y0, 0); m.rotation.z = -Math.PI / 2; m.renderOrder = 11; cutG.add(m); heatA.push({m}); }
  const evM = new THREE.MeshBasicMaterial({color: '#bfe3fb', side: DS, transparent: true, opacity: 0.9, depthWrite: false});
  const evA = []; for (const [x, i] of [[-2.5, 0], [2.2, 1], [-5.5, 2], [5.2, 3]]) { const m = new THREE.Mesh(arrowGeo(1.8, 0.55), evM); m.rotation.z = Math.PI / 2; m.renderOrder = 11; cutG.add(m); evA.push({m, x, i}); }
  const lensTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#8a5d36'; g.fillRect(0, 0, w, h); const r = rnd(9);
    for (let i = 0; i < 70; i++) { g.save(); g.translate(r() * w, r() * h * 0.62); g.rotate(r() * 3); g.fillStyle = ['#b07c47', '#6e4526', '#c99a63'][i % 3]; g.fillRect(-34, -9, 68 + r() * 30, 18); g.restore(); }
    for (let i = 0; i < 26; i++) { g.fillStyle = '#eef6fb'; g.beginPath(); g.ellipse(30 + r() * (w - 60), 40 + r() * h * 0.5, 14 + r() * 10, 9 + r() * 6, r() * 3, 0, 7); g.fill(); }
    g.fillStyle = '#4a3020'; g.fillRect(0, h * 0.64, w, h * 0.18); for (let i = 0; i < 26; i++) { g.fillStyle = '#5fb0f0'; g.beginPath(); g.ellipse(20 + r() * (w - 40), h * 0.66 + r() * h * 0.14, 8, 11, 0, 0, 7); g.fill(); }
    g.fillStyle = '#f2f6fa'; g.fillRect(0, h * 0.82, w, h * 0.18);
    g.font = 'bold 46px sans-serif'; g.textAlign = 'center'; g.lineWidth = 8; g.strokeStyle = '#fbf6ec';
    g.strokeText('воздух', w / 2, 120); g.fillStyle = '#2f6fc4'; g.fillText('воздух', w / 2, 120);
    g.strokeText('мокро', w / 2, h * 0.79 - 8); g.fillStyle = '#1d5fae'; g.fillText('мокро', w / 2, h * 0.79 - 8); }).t;
  const lensG = new THREE.Group(); lensG.position.set(-4.6, 9.0, 0.6); scene.add(lensG);
  const lensF = new THREE.Mesh(new THREE.CircleGeometry(1.75, 48), new THREE.MeshBasicMaterial({map: lensTex})); lensF.renderOrder = 15; lensG.add(lensF);
  const lensR = new THREE.Mesh(new THREE.RingGeometry(1.75, 1.95, 48), new THREE.MeshBasicMaterial({color: '#3a3f4c'})); lensR.position.z = 0.01; lensR.renderOrder = 16; lensG.add(lensR);
  const lensL = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 1.6), new THREE.MeshBasicMaterial({color: '#3a3f4c'})); lensL.position.set(0.9, -2.3, -0.01); lensL.rotation.z = 0.55; lensL.renderOrder = 16; lensG.add(lensL);
  const lensDot = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), new THREE.MeshBasicMaterial({color: '#3a3f4c'})); lensDot.position.set(1.4, -3.05, -0.01); lensDot.renderOrder = 16; lensG.add(lensDot);

  // ── больница: блоки с фасадом-текстурой, плоские крыши с установками, вывеска
  const facTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ece4d6'; g.fillRect(0, 0, w, h); g.fillStyle = '#d7ccba'; g.fillRect(0, h - 10, w, 10);
    g.fillStyle = '#6f8aa3'; g.fillRect(22, 26, 84, 64); g.fillStyle = '#9fb7cc'; g.fillRect(22, 26, 84, 14); g.fillStyle = '#f7f3ea'; g.fillRect(62, 26, 4, 64); g.fillRect(18, 90, 92, 6); }).t;
  facTex.wrapS = facTex.wrapT = THREE.RepeatWrapping;
  const roofHM = M('roofH');
  const block = (x, z, w, d, h) => { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
    const sz = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * sz[f][0] / 4.2, uv.getY(i) * sz[f][1] / 3.4); }
    const fm = new THREE.MeshStandardMaterial({map: facTex, roughness: 0.9});
    const m = new THREE.Mesh(g, [fm, fm, roofHM, roofHM, fm, fm]); m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = true; scene.add(m);
    box(w + 0.6, 0.6, d + 0.6, 'wall', x, h + 0.3, z, {r: 0.05}); // парапет
    return m; };
  block(HX, HZ, 54.6, 16, 23.8); block(HX - 40, HZ + 2, 25.2, 14, 13.6); block(HX + 40, HZ + 2, 25.2, 14, 13.6); block(HX, HZ - 18, 33.6, 14, 17);
  box(10, 4, 6, 'glass', HX - 22, 2, HZ + 11, {r: 0.1, mat: {smooth: true, rough: 0.2}}); box(11, 0.4, 7, 'wall', HX - 22, 4.2, HZ + 11, {r: 0.05});
  const vents = []; for (const [x, z] of [[-14, HZ - 2], [-4, HZ + 2], [8, HZ - 3], [18, HZ + 1]]) { box(6, 2.4, 4, 'metal', x, 25.4, z, {r: 0.1}); const f = cyl(1.2, 1.2, 0.25, 'dark', x, 26.75, z, {seg: 14}); vents.push(f); }
  { const {t} = canvasTex(1024, 160, (g, w, h) => { g.fillStyle = '#2f5f9e'; g.fillRect(0, 0, w, h); g.fillStyle = '#fbf6ec'; g.font = 'bold 104px sans-serif'; g.textAlign = 'center'; g.fillText('БОЛЬНИЦА', w / 2, 116); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.5), new THREE.MeshBasicMaterial({map: t})); m.position.set(HX, 21.6, HZ + 8.25); scene.add(m); }
  const roofSnow = []; for (const [x, z, w, d, h] of [[HX, HZ, 54.6, 16, 23.8], [HX - 40, HZ + 2, 25.2, 14, 13.6], [HX + 40, HZ + 2, 25.2, 14, 13.6], [HX, HZ - 18, 33.6, 14, 17]]) roofSnow.push(box(w - 0.4, 0.3, d - 0.4, 'snowF', x, h + 0.75, z, {r: 0.1, cast: false}));
  // ── насосная и трубы
  block(PH[0], PH[1], 8.4, 6, 4.4); { const sh = new THREE.Shape(); sh.moveTo(-3.9, 0); sh.lineTo(3.9, 0); sh.lineTo(0, 1.6); sh.closePath();
    
    box(1.4, 2.4, 0.2, 'door', PH[0] - 2, 1.2, PH[1] + 3.02, {r: 0.02}); }
  roofSnow.push(box(8, 0.25, 5.6, 'snowF', PH[0], 5.0, PH[1], {r: 0.08, cast: false}));
  const V = (a) => new THREE.Vector3(...a);
  const coldC = new THREE.CatmullRomCurve3([[5, -6.6, -3], [8.5, -6.4, -3], [13, -2.4, -3], [16.5, 0.45, -3.2], [18.6, 0.6, -4], [19.2, 0.6, -5.5]].map(V), false, 'catmullrom', 0.2);
  const hospC = new THREE.CatmullRomCurve3([[26.4, 0.6, -8], [29.5, 0.5, -9], [31.5, 0.5, -14], [31.5, 0.5, -52], [26, 0.5, -57], [14, 0.6, -62.5]].map(V), false, 'catmullrom', 0.15);
  const backC = new THREE.CatmullRomCurve3([[12, 0.6, -62.5], [24, 0.5, -58.5], [33.3, 0.5, -53], [33.3, 0.5, -12], [31, 0.5, -6.5], [26.4, 0.6, -5.5]].map(V), false, 'catmullrom', 0.15);
  const pileC = new THREE.CatmullRomCurve3([[17.6, 0.7, -8.5], [16, 0.8, -9.5], [14, 0, -10.2], [11, 0, -10.4], [8, 0, -10.2], [4, 0, -9.7], [1, 0, -9.4]].map(([x, y, z]) => new THREE.Vector3(x, Math.max(y, F(x, z) + 0.7), z)), false, 'catmullrom', 0.3);
  for (const [c, role] of [[coldC, 'pipeC'], [hospC, 'pipeC'], [backC, 'pipeW']]) add(new THREE.TubeGeometry(c, 80, 0.32, 8), role, 0, 0, 0, {});
  const pileTube = add(new THREE.TubeGeometry(pileC, 60, 0.26, 8), 'pipeW', 0, 0, 0, {});
  for (const z of [-20, -30, -40, -50]) for (const x of [31.5, 33.3]) box(0.5, 0.3, 0.5, 'stone', x, 0.15, z, {r: 0.04});
  const head = cyl(0.12, 0.35, 0.7, 'metal', 1, F(1, -9.4) + 1.25, -9.4, {seg: 10});
  const beadG = new THREE.SphereGeometry(0.42, 10, 8);
  const mkB = (c, n, col, em) => { const mm = new THREE.MeshStandardMaterial({color: col, roughness: 0.3, emissive: new THREE.Color(em), emissiveIntensity: 0.5}); const L = []; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(beadG, mm); m.renderOrder = 6; scene.add(m); L.push(m); } return {c, L}; };
  const beads = [mkB(coldC, 7, '#5aa8ee', '#2f6fc4'), mkB(hospC, 22, '#5aa8ee', '#2f6fc4'), mkB(backC, 22, '#f29a55', '#d9662a'), mkB(pileC, 8, '#f29a55', '#d9662a')];
  const sprayM = new THREE.MeshStandardMaterial({color: '#7fc0f0', roughness: 0.3, emissive: new THREE.Color('#4f9fe8'), emissiveIntensity: 0.4});
  const sprays = []; for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), sprayM); scene.add(m); sprays.push(m); }

  // ── самосвал (зима) и снежная пушка на правом краю
  const truck = new THREE.Group(); scene.add(truck); truck.rotation.y = 0;
  box(9.5, 0.6, 2.6, 'dark', 0, 1.1, 0, {parent: truck, r: 0.06});
  box(2.6, 2.6, 2.6, 'truckC', 3.4, 2.7, 0, {parent: truck, r: 0.18}); box(0.1, 1.1, 2.1, 'glass', 2.07, 3.2, 0, {parent: truck, r: 0.02, mat: {smooth: true}});
  const bodyP = new THREE.Group(); bodyP.position.set(-4.6, 1.5, 0); truck.add(bodyP);
  const body = new THREE.Group(); body.position.set(3.2, 1.25, 0); bodyP.add(body);
  box(6.4, 0.25, 2.6, 'truckB', 0, -1.1, 0, {parent: body, r: 0.04}); for (const s of [-1, 1]) box(6.4, 2.2, 0.18, 'truckB', 0, 0, s * 1.22, {parent: body, r: 0.04}); box(0.2, 2.2, 2.6, 'truckB', 3.1, 0, 0, {parent: body, r: 0.04});
  const load = add(blob(1.6, 91, 0.25, 1.4, 1.9, 0.7, 0.75), 'snowF', 0, 0.6, 0, {parent: body});
  for (const x of [-3, -1.6, 3.2]) for (const s of [-1, 1]) cyl(0.75, 0.75, 0.5, 'tire', x, 0.75, s * 1.25, {parent: truck, seg: 14, rot: [Math.PI / 2, 0, 0]});
  const chunks = []; for (let i = 0; i < 10; i++) chunks.push(add(blob(0.5 + hash3(i, 1, 2) * 0.5, 120 + i, 0.3, 1.4), 'snowF', 0, 0, 0, {}));
  const gun = new THREE.Group(); gun.position.set(18.5, 0, -24); scene.add(gun);
  for (const a of [0, 2.1, 4.2]) { const m = cyl(0.08, 0.08, 3.2, 'metal', Math.cos(a) * 0.7, 1.5, Math.sin(a) * 0.7, {parent: gun, seg: 5}); m.rotation.set(Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22); }
  const barrel = new THREE.Group(); barrel.position.set(0, 3.2, 0); barrel.rotation.z = Math.PI / 2 + 0.45; gun.add(barrel);
  cyl(0.9, 0.75, 2.2, 'gunM', 0, 0, 0, {parent: barrel, seg: 16}); cyl(0.95, 0.95, 0.2, 'dark', 0, 1.1, 0, {parent: barrel, seg: 16});
  const flakes = []; const flM = new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 1, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.25});
  for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), flM); scene.add(m); flakes.push(m); }

  // ── деревья, ели, облака
  const crowns = [];
  for (const [x, z, h, s] of [[-26, -8, 7, 31], [-34, -26, 8, 32], [40, -32, 7, 33], [-24, -36, 6.5, 34], [34, -16, 7, 36], [-48, -58, 8, 37], [50, -58, 7.5, 38]]) {
    const {crown} = tree(x, 0, z, h, 2.8, s, {bare: true}); const L = new THREE.Group(); crown.add(L); crowns.push(L);
    const r = rnd(s); for (let i = 0; i < 6; i++) add(blob(1.5 + r() * 0.7, s * 10 + i, 0.18, 1.6), i % 2 ? 'leaf' : 'leaf2', (r() - 0.5) * 3.4, 1.4 + r() * 2.6, (r() - 0.5) * 3.4, {parent: L}); }
  { const r = rnd(9); for (let i = 0, n = 0; i < 900 && n < 70; i++) { const x = lerp(-150, 150, r()), z = lerp(-190, -90, r()); if (Math.abs(x) < 60 && z > -100) continue; fir(x, 0, z, 3.5 + r() * 2.5, true); n++; } }
  { const r = rnd(19); for (let i = 0, n = 0; i < 400 && n < 24; i++) { const x = lerp(-120, 120, r()), z = lerp(-40, -5, r()); if (Math.abs(x) < 38) continue; fir(x, 0, z, 3 + r() * 2, true); n++; } }
  const clouds = [cloud(sky, -60, 70, -260, 9, 51), cloud(sky, 30, 82, -290, 11, 52), cloud(sky, 90, 64, -240, 8, 53), cloud(sky, -120, 76, -300, 10, 54)];
  const snowMs = []; const snowMat = M('snow', {}); scene.traverse((o) => { if (o.isMesh && o.material === snowMat) { o.userData.s0 = o.scale.clone(); snowMs.push(o); } });
  roofSnow.forEach((o) => (o.userData.s0 = o.scale.clone()));
  const beadOn = (b, on, t, sp) => b.L.forEach((m, i) => { const u = ((t * sp + i / b.L.length) % 1 + 1) % 1; m.visible = on > 0.03; if (!m.visible) return; m.position.copy(b.c.getPointAt(u)); m.scale.setScalar(Math.max(0.01, on)); });

  const animate = (q) => {
    const t = q.t ?? 0, wn = sm(q.winter ?? 0);
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.5 + 0.1 * i); });
    grassM.color.copy(grassC).lerp(snowC, wn); hillMs.forEach(({m, c}) => m.color.copy(c).lerp(snowC, wn * 0.8));
    crowns.forEach((L) => { const s = Math.max(0.001, 1 - wn); L.scale.setScalar(s); L.visible = s > 0.01; });
    for (const o of [...snowMs, ...roofSnow]) { const s = sm(wn * 1.3 - 0.15); o.visible = s > 0.02; o.scale.set(o.userData.s0.x, o.userData.s0.y * Math.max(0.01, s), o.userData.s0.z); }
    // снег
    const sn = cl(q.snow ?? 1), mt = cl(q.melt ?? 0), L = lerp(-DEEP, 9, sn), wt = cl(q.water ?? 1), ch = cl(q.chips ?? 1);
    const wth = (x) => 0.55 * wt * cl((9 - Math.abs(x)) / 2) * (sn > 0.05 ? 1 : 0);
    const top = (x, z) => Math.max(tb(x, z), Math.min(F(x, z, mt), L));
    const has = (x, z) => top(x, z) > tb(x, z) + 0.06;
    const cov = (x) => sm((lerp(-22, 22, ch) - x) / 3);
    snowTop.set((x, z) => (has(x, z) ? top(x, z) : tb(x, z) - 0.4));
    chipTop.set((x, z) => (has(x, z) && cov(x) > 0.02 ? top(x, z) + 0.3 * cov(x) + 0.01 : tb(x, z) - 0.5));
    chipTop.m.visible = ch > 0.01; snowTop.m.visible = sn > 0.01;
    snowS.set((x) => tb(x, 0) + wth(x), (x) => (has(x, 0) ? top(x, 0) : tb(x, 0) + wth(x)), 0.07, 0.17);
    chipS.set((x) => (has(x, 0) ? top(x, 0) : -50), (x) => (has(x, 0) ? top(x, 0) + 0.3 * cov(x) : -50), 0.12, 0.6);
    chipS.m.visible = ch > 0.01;
    watS.set((x) => tb(x, 0), (x) => tb(x, 0) + wth(x)); watS.m.visible = wt > 0.02 && sn > 0.05;
    const rl = sm(q.ruler ?? 0); ruler.visible = rl > 0.02; rulBar.scale.y = Math.max(0.01, 7 * rl); rulBar.position.y = 3.5 * rl; rulTicks.forEach((m, i) => (m.visible = rl * 7 >= i - 0.01));
    const th = sm(q.therm ?? 0); tW.g.visible = th > 0.02; tW.g.scale.setScalar(Math.max(0.01, th) * 6); tW.draw(q.tW ?? 2);
    // солнце и пар
    const ht = cl(q.heat ?? 0); heatA.forEach(({m}, i) => { const v = sm(ht * 1.6 - i * 0.2); m.visible = v > 0.02; m.scale.set(Math.max(0.01, v), 1, 1); });
    const ev = cl(q.evap ?? 0); evA.forEach(({m, x, i}) => { const u = ((t * 0.35 + i * 0.27) % 1 + 1) % 1; m.visible = ev > 0.03; m.position.set(x, F(x, 0) + 0.6 + u * 3.2, 0); evM.opacity = 0.85 * ev; m.scale.setScalar(Math.max(0.01, ev) * (0.7 + 0.3 * Math.sin(u * Math.PI))); });
    const ln = sm(q.lens ?? 0); lensG.visible = ln > 0.02; lensG.scale.setScalar(Math.max(0.01, ln));
    // трубы
    const fl = cl(q.flow ?? 0), rt = cl(q.ret ?? 0), sp = cl(q.spray ?? 0);
    beadOn(beads[0], fl, t, 0.12); beadOn(beads[1], fl, t, 0.05); beadOn(beads[2], rt, t, 0.05); beadOn(beads[3], rt, t, 0.12);
    pileTube.visible = head.visible = sn > 0.9 && ch > 0.9;
    sprays.forEach((m, i) => { const u = ((t * 0.6 + i / sprays.length) % 1 + 1) % 1, a = i * 2.4, R = 4.5 * u; m.visible = sp > 0.03 && pileTube.visible;
      if (!m.visible) return; const x = 1 + Math.cos(a) * R, z = -9.4 + Math.sin(a) * R * 0.8, y0 = F(1, -9.4) + 1.6; m.position.set(x, y0 + 2.2 * Math.sin(u * Math.PI) - 1.6 * u, z); m.scale.setScalar(sp); });
    vents.forEach((f, i) => (f.rotation.y = t * (1.5 + 2 * fl) + i));
    // самосвал: подъезжает задом к краю (кузов к чаше), поднимает кузов
    const dr = sm(q.drive ?? 0), tp = sm(q.tip ?? 0); truck.visible = wn > 0.4 && (q.drive ?? 0) > 0;
    truck.position.set(lerp(60, 21.6, dr), 0, -16); bodyP.rotation.z = 0.75 * tp; load.scale.setScalar(Math.max(0.01, 1 - tp * 0.85)); load.visible = tp < 0.97;
    chunks.forEach((m, i) => { const u = cl(tp * 1.4 - hash3(i, 2, 1) * 0.4); m.visible = truck.visible && u > 0.02 && u < 0.98; if (!m.visible) return; const k = sm(u);
      const xe = 9 - hash3(i, 4, 1) * 5; m.position.set(lerp(16.5, xe, k), lerp(2.6, top(xe, -16) + 0.4, k * k) + 0.8 * Math.sin(k * Math.PI), -16 + (hash3(i, 3, 1) - 0.5) * 2.5); });
    const gn = cl(q.gun ?? 0); gun.visible = wn > 0.4;
    flakes.forEach((m, i) => { const u = ((t * 0.45 + i / flakes.length) % 1 + 1) % 1; m.visible = gn > 0.03 && gun.visible; if (!m.visible) return;
      const sx = 18.5 - 2.0, sy = 3.2 + 0.9, d = 13 * u, spread = (hash3(i, 7, 1) - 0.5) * 4 * u; m.position.set(sx - d, sy + 6 * u - 7 * u * u, -24 + spread); m.scale.setScalar(gn * (0.6 + 0.6 * u)); });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
