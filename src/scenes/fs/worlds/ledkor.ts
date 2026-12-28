// @ts-nocheck
// Мир «Корабль изо льда» (29.12): верстак над горным озером (опыты со льдом) → океан и авианосец 600 м → модель на озере → дно озера.
// q: set 0 верстак | 1 океан | 2 озеро с моделью | 3 дно; fx — где центр тени на верстаке
//  верстак: b1 0..1 пуля в лёд с опилками (удар на 0.5), b2 0..1 пуля в чистый лёд (удар на 0.35), saw 0..1 вода и опилки в банке, cr1/cr2 0..1 трещины, mt 0..1 таяние, sc 0..1 весы (грузы встают по одному)
//  океан: open 0..1 нос отъезжает (виден срез), sag 0..1 корабль прогнулся, torp 0..1 торпеда (удар на 0.5), cold 0..1 холод в трубах, go 0..1 взлёт, ref — где стальной корабль-мерка
//  озеро: cool 0..1, mm 0..1 модель тает и тонет
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeKit, rnd, sm, lerp, vnoise} from '../kit';
import {makeHero, pbr} from '../hero';

export const LOOK = 2, NEAR = 1, FAR = 1600, FOG = [170, 900], SHADOW = 14, SUNAT = [0, 0, 0], SKYR = 1400;
export const T = {
  crater: [0.6, 3.4, 2.05], water: [8, 2.4, 2.1], dust: [8, 4.95, 2.1], fibre: [23.6, 4.1, 0.6], coat: [38.5, 3.4, 1.4], fridge: [47.6, 3.0, 1.2], ship: [56.4, 3.2, 1.2],
  wall: [40, 5.6, 5.0], pipe: [40, 5.4, 2.0], steelship: [6, 3.5, 34], motor: [2.6, 4.7, 1.0], ice: [-2, 1.8, 3.1], junk: [0.5, 2.6, 0.5],
};
export const ORBITS = {hook: {c: [0, 3.1, 0], r: [21, 18.5], h: [1.2, 2.8], a: [-12, 30], fov: 40}};
export const CAMS = {
  a0: {pos: [8.2, 5.6, 14.5], look: [0.5, 2.9, 0.5], fov: 40}, a1: {pos: [5.6, 4.8, 13.4], look: [0.8, 2.7, 1.2], fov: 40},
  c0: {pos: [-3.0, 5.4, 17.5], look: [-7.4, 2.7, 0], fov: 40}, c1: {pos: [-3.6, 5.8, 18.5], look: [-7.2, 2.4, 0.6], fov: 40},
  j0: {pos: [12.4, 7.0, 17.5], look: [8.2, 3.9, 0], fov: 40}, j1: {pos: [11.2, 6.0, 14.5], look: [8.1, 3.7, 0], fov: 40},
  k0: {pos: [18.4, 5.4, 14.5], look: [17, 3.7, 0], fov: 40}, k1: {pos: [18.0, 4.6, 13.2], look: [17.1, 3.6, 0], fov: 40}, k2: {pos: [22.4, 5.2, 9.6], look: [23.5, 4.1, 0], fov: 40},
  m0: {pos: [37.4, 5.6, 21.5], look: [35.9, 1.8, 0], fov: 40}, m1: {pos: [36.4, 5.4, 24.5], look: [35.8, 1.6, 0], fov: 40},
  s0: {pos: [55.5, 8, 34], look: [52, 4.3, 0], fov: 40}, s1: {pos: [50, 6.4, 30.5], look: [52, 4.3, 0], fov: 40},
  o0: {pos: [98, 20, 38], look: [24, 0, 0], fov: 42}, o1: {pos: [126, 40, 74], look: [12, 0, 4], fov: 42},
  r0: {pos: [84, 10, 52], look: [46, 1, 26], fov: 40}, e2: {pos: [118, 28, 62], look: [14, -3, 0], fov: 42},
  r1: {pos: [74, 8, 47], look: [45, 1, 24], fov: 40}, g2: {pos: [106, 17, 74], look: [12, 4, 0], fov: 42},
  t0: {pos: [19, 10, 36], look: [2, 2.5, 8], fov: 42}, w0: {pos: [72, 12.5, 23], look: [41, 2.2, 0], fov: 40}, w1: {pos: [63, 9.5, 15], look: [41, 2.2, 0], fov: 40},
  g0: {pos: [122, 28, 66], look: [8, 3, 0], fov: 42}, g1: {pos: [112, 17, 78], look: [11, 4, 0], fov: 42},
  l0: {pos: [21, 8.6, 26], look: [0, 0.8, 0], fov: 40}, l1: {pos: [15, 7.6, 19], look: [0.8, 2.6, 0], fov: 40}, l2: {pos: [11.5, 7.2, 13], look: [2.0, 3.6, 0], fov: 40},
  n0: {pos: [17, 7, 22], look: [0, 0.6, 0], fov: 40}, n1: {pos: [20, 6, 24], look: [0, 0.6, 0], fov: 40},
  d0: {pos: [12, 4.6, 19.5], look: [0, 1.9, 0], fov: 42}, d1: {pos: [5, 3.4, 17], look: [0.3, 1.8, 0], fov: 42},
  e0: {pos: [98, 13, 38], look: [24, 0, 0], fov: 42}, e1: {pos: [112, 24, 56], look: [16, -2, 0], fov: 42},
  cover: {pos: [9.5, 5.6, 17], look: [0.4, 3.6, 0], fov: 40},
};
const hs = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const V = (a) => new THREE.Vector3(...a);

export function build(scene, sky) {
  const K = makeKit(scene, {rock: '#7d8794', rock2: '#98a1ac', cap: '#f4f8fb', shoreC: '#8d9a6c', silt: '#8b8a6a', weed: '#3f7a4a'}), {cloud, add: kadd, blob} = K, H = makeHero(scene), {M} = H;
  const sun = scene.children.find((c) => c.isDirectionalLight && c.castShadow);
  // ── материалы льда
  const tx = (kind) => { const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), r = rnd(kind === 'saw' ? 3 : 8);
    g.fillStyle = kind === 'clear' ? '#d4ecf7' : kind === 'brick' ? '#bfdde9' : '#c3dfe9'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 60; i++) { const x = r() * n, y = r() * n, R = 40 + r() * 90, q = g.createRadialGradient(x, y, 0, x, y, R), a = kind === 'clear' ? '255,255,255' : r() < 0.6 ? '255,255,255' : '142,192,214'; q.addColorStop(0, `rgba(${a},.5)`); q.addColorStop(1, `rgba(${a},0)`); g.fillStyle = q; g.fillRect(0, 0, n, n); }
    if (kind !== 'clear') for (let i = 0; i < (kind === 'saw' ? 1300 : 420); i++) { const x = r() * n, y = r() * n, a = r() * 6.28, l = 5 + r() * 13; g.strokeStyle = ['#a8763f', '#c79a5c', '#8c5f30', '#f3e6c8'][i % 4]; g.globalAlpha = kind === 'saw' ? 0.8 : 0.4; g.lineWidth = 1.5 + r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    if (kind === 'brick') { g.globalAlpha = 1; g.strokeStyle = '#8fb9cb'; g.lineWidth = 6; for (let j = 0; j < 4; j++) { const y = j * 128 + 2; g.beginPath(); g.moveTo(0, y); g.lineTo(n, y); g.stroke(); for (let i = 0; i < 2; i++) { const x = i * 256 + (j % 2) * 128 + 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 128); g.stroke(); } } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const sawT = tx('saw'); sawT.repeat.set(0.2, 0.2); const brT = tx('brick'); brT.repeat.set(1 / 12, 1 / 6.4); const brS = brT.clone(); brS.repeat.set(1 / 6, 1 / 3.2); const clT = tx('clear'); clT.repeat.set(0.2, 0.2);
  const iceM = (map, o = {}) => new THREE.MeshPhysicalMaterial({map, color: '#ffffff', roughness: 0.16, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08, ...o});
  const pyk = iceM(sawT), hullM = iceM(brT), modM = iceM(brS), clear = iceM(clT, {color: '#c4e6f7', roughness: 0.07, clearcoat: 1, clearcoatRoughness: 0.04, transparent: true, opacity: 0.7});
  const rust = pbr('#8a5a3c', 0.35, 0.75, {bump: 'cast', bk: 0.5}), grey = pbr('#7f8b97', 0.45, 0.45, {bump: 'brush', bk: 0.1}), greyD = pbr('#4b545e', 0.4, 0.55);
  const S0 = H.grp(), S1 = H.grp(), S2 = H.grp(), S3 = H.grp(), NAT = H.grp();

  // ── природа: озеро в горах (общая для верстака и модели)
  const lakeW = H.water(900, 520, NAT, 0, 0, -150, {color: '#2f8fa3', f: 0.9, a: 0.045});
  const land = (x, z) => { const b = sm((-z - 62) / 26) + sm((Math.abs(x) - 78 - 0.12 * -z) / 30); return -3 + 7 * Math.min(1, b) * (0.7 + 0.5 * vnoise(x * 0.05, 3, z * 0.05)) + 14 * sm((-z - 95) / 80) * vnoise(x * 0.02, 5, z * 0.02); };
  { const g = new THREE.PlaneGeometry(700, 330, 100, 48); g.rotateX(-Math.PI / 2); g.translate(0, 0, -150); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, land(p.getX(i), p.getZ(i))); g.computeVertexNormals(); kadd(g, 'shoreC', 0, 0, 0, {parent: NAT, cast: false}); }
  { // горы со снежными шапками: цвет по высоте вершины
    const mt = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 0.95}); const c1 = new THREE.Color('#71809a'), c2 = new THREE.Color('#f3f7fb'), c3 = new THREE.Color('#5f7d68');
    [[-120, -330, 120, 150], [10, -380, 135, 190], [135, -320, 100, 140], [-250, -340, 110, 130], [260, -360, 125, 160], [70, -300, 66, 90], [-55, -290, 58, 90]].forEach(([x, z, h, r], k) => { const g = new THREE.ConeGeometry(r, h, 26, 12).toNonIndexed(), p = g.attributes.position, col = []; const f = (a, b, c) => vnoise(a * 0.035 + k * 9, b * 0.05, c * 0.035) - 0.5;
      for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), q = 1 + 0.75 * f(a, b, c); p.setXYZ(i, a * q, b + h * 0.16 * f(c, a, b), c * q); }
      for (let i = 0; i < p.count; i += 3) { const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3 / h + 0.5, w = y + 0.22 * f(p.getX(i) * 2, y * 60, p.getZ(i) * 2), cc = w > 0.45 ? c2 : w < 0.2 ? c3 : c1; for (let j = 0; j < 3; j++) col.push(cc.r, cc.g, cc.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const e = new THREE.Mesh(g, mt); e.position.set(x, h / 2 - 6, z); e.rotation.y = 0.9 + k * 1.7; NAT.add(e); }); }
  { const n0 = scene.children.length, r = rnd(12); for (let i = 0; i < 95; i++) { const x = (r() - 0.5) * 300, z = -74 - r() * 60; if (land(x, z) > 1) K.fir(x, land(x, z) - 0.6, z, 2.4 + r() * 2); } scene.children.slice(n0).forEach((c) => NAT.add(c)); }
  const clouds = [cloud(sky, -260, 250, -900, 34, 51), cloud(sky, 220, 330, -950, 40, 52), cloud(sky, 460, 210, -860, 26, 53), cloud(sky, -520, 190, -820, 30, 54), cloud(sky, 20, 190, -1000, 24, 55)];

  // ════ ВЕРСТАК
  for (let i = 0; i < 9; i++) H.bbox(104, 0.7, 2.95, 'wood', S0, 22, -0.36, -6.5 + i * 3.0, {b: 0.07}); H.bbox(104, 1.6, 0.6, 'woodDark', S0, 22, -1.5, 18.4); for (const x of [-26, 10, 45, 70]) H.bbox(1.6, 16, 1.6, 'woodDark', S0, x, -8.5, 16.5);
  const block = (w, h, d, m, p, x, y, z) => H.bbox(w, h, d, m, p, x, y + h / 2, z, {b: 0.16});
  block(5, 6, 4, pyk, S0, 0, 0, 0);
  const frost = (x, z, n, seed, R) => { const r = rnd(seed), L = []; for (let i = 0; i < n; i++) { const g = blob(0.14 + r() * 0.26, seed + i, 0.4, 1.5, 1, 0.7, 1, 0); const a = r() * 6.28, q = R * (0.75 + 0.5 * r()); g.translate(x + Math.cos(a) * q, 0.12, z + Math.sin(a) * q * 0.8); L.push(g); } H.add(mergeGeometries(L), pbr('#e8f5fb', 0, 0.25, {flatShading: true}), S0); };
  frost(0, 0, 26, 31, 4.1); frost(-7.4, 0, 12, 32, 4.4); frost(35.4, 9.6, 14, 33, 2.6);
  { const p = [[3.4, 7.2], [-2.6, 7.6], [-10.5, 6.6], [13.2, 6.4], [20.6, 6.2], [35.9, 4.9], [41.5, 6.2], [47, 7.4]]; p.forEach(([x, z], i) => { const g = H.grp(S0, x, 0, z); g.rotation.y = i * 1.3; if (i % 3 === 0) { H.bbox(3.2, 0.5, 0.75, 'woodDark', g, 0, 0.27, 0); H.bbox(1.1, 0.9, 1.1, 'steel', g, 1.6, 0.47, 0, {b: 0.08}); } // молоток
      else if (i % 3 === 1) { H.turned([[0, 0.02], [0.85, 0.02], [0.95, 0.1], [0.95, 1.1], [0.88, 1.1], [0.86, 0.14], [0, 0.12]], 'copper', g); H.rod(0.84, 0.7, new THREE.MeshStandardMaterial({color: '#c99a5e', roughness: 1}), g, 0, 0.62, 0); } // миска опилок
      else { H.rod(0.09, 3.6, 'glass', g, 0, 0.16, 0, 'x'); H.rod(0.05, 1.7, 'red', g, -0.8, 0.16, 0, 'x'); H.add(new THREE.SphereGeometry(0.16, 16, 12), 'red', g, -1.8, 0.18, 0); H.bbox(4.2, 0.1, 0.6, 'white', g, 0, 0.05, 0); } }); } // термометр
  [[50.2, 8.2, 0.3, 0], [53.0, 8.0, -0.2, 0], [51.7, 8.1, 0.05, 0.66], [54.6, 10.2, 0.9, 0], [49.4, 11.4, -0.5, 0]].forEach(([x, z, r, y]) => { H.bbox(2.6, 0.62, 1.0, 'steel', S0, x, 0.32 + y, z, {b: 0.1}).rotation.y = r; }); // стальные слитки перед весами
  // пуля: гильзы нет, только латунная пуля
  const mkBullet = () => { const g = H.grp(S0), e = H.grp(g); H.turned([[0, 0], [0.3, 0], [0.33, 0.06], [0.33, 0.75], [0.3, 1.0], [0.2, 1.25], [0.08, 1.38], [0, 1.4]], 'copper', e, 0, -0.7, 0); return g; };
  const B1 = mkBullet(), B2 = mkBullet(), HIT1 = V([0.6, 3.4, 2.1]), HIT2 = V([-7.2, 3.5, 2.1]), UP = V([0, 1, 0]);
  const crater = H.add(new THREE.CircleGeometry(0.55, 11), pbr('#fbf6ea', 0, 0.9, {flatShading: true}), S0, 0.6, 3.4, 2.03, {cast: false}); const crat2 = H.add(new THREE.CircleGeometry(0.26, 9), pbr('#a98f63', 0, 0.9), S0, 0.6, 3.4, 2.06, {cast: false});
  const wakeM = new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.4, depthWrite: false}), trail = [0, 1].map(() => { const e = H.add(new THREE.CylinderGeometry(0.02, 0.16, 5, 12, 1, true), wakeM, S0); e.userData.noLine = true; return e; });
  const chips = Array.from({length: 18}, (_, i) => ({e: H.add(blob(0.08 + hs(i, 1) * 0.13, 80 + i, 0.5, 1.5, 1.2, 0.8, 1, 0), pbr('#d8eef6', 0, 0.3, {flatShading: true}), S0), vx: (hs(i, 2) - 0.45) * 6, vy: hs(i, 3) * 5, vz: 1.2 + hs(i, 4) * 4.5}));
  // чистый лёд: осколки с общими вершинами складываются в целый блок
  const shards = []; { const nx = 4, ny = 5, nz = 3, W = 5, h = 6, D = 4, r = rnd(44), P = {}; const pt = (i, j, k) => (P[`${i},${j},${k}`] ??= [(-0.5 + i / nx) * W + (i % nx ? (r() - 0.5) * 0.9 : 0), j / ny * h + (j % ny ? (r() - 0.5) * 0.8 : 0), (-0.5 + k / nz) * D + (k % nz ? (r() - 0.5) * 0.8 : 0)]);
    const F = [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]];
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) { const c = []; for (let n = 0; n < 8; n++) c.push(pt(i + ((n >> 2) & 1), j + ((n >> 1) & 1), k + (n & 1))); const o = [0, 1, 2].map((a) => c.reduce((s, q) => s + q[a], 0) / 8), pos = [], uv = []; for (const f of F) for (const t of [[0, 2, 1], [0, 3, 2]]) for (const n of t) { const q = c[f[n]]; pos.push(q[0] - o[0], q[1] - o[1], q[2] - o[2]); uv.push(q[0] + q[2], q[1]); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); const m = H.add(g, clear, S0, -7.4 + o[0], o[1], o[2]); m.castShadow = true; m.visible = false; const d = V([o[0] - 0.2, o[1] - 3.2, o[2] - 1.5]); shards.push({m, o: V([-7.4 + o[0], o[1], o[2]]), v: d.clone().multiplyScalar(1.5 + r() * 0.8).add(V([(r() - 0.5) * 2, 2.2 + r() * 2.4, 0.8 * (r() - 0.3)])), a: [(r() - 0.5) * 5, (r() - 0.5) * 5, (r() - 0.5) * 5], fl: 0.35 + r() * 0.3}); } }
  const solid = block(5, 6, 4, clear, S0, -7.4, 0, 0); solid.castShadow = true;
  // банка: 86 % воды и 14 % опилок
  const J = H.grp(S0, 8, 0, 0); H.turned([[0, 0.02], [2.0, 0.02], [2.12, 0.14], [2.12, 6.2], [2.2, 6.3], [2.12, 6.4]], 'glass', J); H.ring(2.13, 0.07, 'chrome', J, 0, 6.35, 0);
  const jw = H.rod(2.02, 4.7, new THREE.MeshPhysicalMaterial({color: '#63b7dc', roughness: 0.05, transparent: true, opacity: 0.72, clearcoat: 1}), J, 0, 2.45, 0, 'y', {seg: 64}); jw.renderOrder = -1; jw.userData.noLine = true;
  const dustM = new THREE.MeshStandardMaterial({color: '#c4935a', roughness: 1, bumpMap: sawT, map: sawT}); const jd = H.rod(2.03, 0.78, dustM, J, 0, 5.2, 0, 'y', {seg: 64});
  const scoop = H.grp(S0, 11.0, 9.1, 0); H.bbox(3.6, 0.2, 2.2, 'wood', scoop, 0, 0, 0); for (const z of [-1.1, 1.1]) H.bbox(3.6, 1.1, 0.2, 'wood', scoop, 0, 0.5, z); H.bbox(0.2, 1.1, 2.2, 'wood', scoop, 1.8, 0.5, 0); H.rod(0.2, 2.6, 'woodDark', scoop, 3.1, 0.4, 0, 'x'); const heap = H.add(blob(1, 5, 0.2, 2, 1.5, 0.55, 0.95, 2), dustM, scoop, 0.2, 0.3, 0);
  const NG = 170, grains = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.07, 0.09), new THREE.MeshStandardMaterial({color: '#c99a5c', roughness: 1}), NG); grains.frustumCulled = false; S0.add(grains);
  // пластины с трещинами
  const CR = [[0.3, 7], [0.65, 6.1], [0.1, 5.3], [0.55, 4.4], [-0.15, 3.5], [0.35, 2.6], [-0.2, 1.7], [0.2, 0.9], [-0.05, 0]];
  const half = (s) => { const g = H.grp(S0, 17, 0.06, 0); const p = [[s * 2.6, 0], ...[...CR].reverse().map((a) => [a[0], a[1]]), [s * 2.6, 7]]; H.plate(s > 0 ? [...p].reverse() : p, 0.8, clear.clone(), g, 0, 0, -0.4, {b: 0.02}).material.opacity = 0.86; return g; }; const hl = half(-1), hr = half(1);
  const crackM = new THREE.MeshBasicMaterial({color: '#173a58'}), mkCrack = (pts, x, z, w) => { const S = pts.slice(1).map((b, i) => { const a = pts[i], g = H.grp(S0, x + a[0], 0.06 + a[1], z), l = Math.hypot(b[0] - a[0], b[1] - a[1]); g.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); const e = H.add(new THREE.PlaneGeometry(1, w * (1 - 0.5 * i / pts.length)).translate(0.5, 0, 0), crackM, g, 0, 0, 0, {cast: false}); return {g, e, l}; }); return (k, wd = 1) => S.forEach((s, i) => { const u = Math.min(1, Math.max(0, k * S.length - i)); s.g.visible = u > 0.01 && wd > 0.02; s.e.scale.y = Math.max(0.02, wd); s.e.scale.x = Math.max(0.01, u * s.l * 1.04); }); };
  const cr1 = mkCrack(CR, 17, 0.46, 0.16);
  const slab = H.bbox(5.2, 7, 0.8, clear.clone(), S0, 23.5, 3.56, 0, {b: 0.06}); slab.material.opacity = 0.9; slab.material.color.set('#d5ecf2');
  const fib = (n, seed, w, h, d, r0, f) => { const r = rnd(seed), L = []; for (let i = 0; i < n; i++) { const p = f(r), a = r() * 3.14, l = (n > 600 ? 0.25 : 0.5) + r() * (n > 600 ? 0.4 : 0.9), b = (r() - 0.5) * 0.4; const c = new THREE.QuadraticBezierCurve3(V([p[0] - Math.cos(a) * l / 2, p[1] - Math.sin(a) * l / 2, p[2]]), V([p[0] + b, p[1] + b, p[2] + d]), V([p[0] + Math.cos(a) * l / 2, p[1] + Math.sin(a) * l / 2, p[2]])); L.push(new THREE.TubeGeometry(c, 8, r0 * (0.6 + 0.8 * r()), 6)); } return mergeGeometries(L); };
  const fm = pbr('#b9824a', 0, 0.75); H.add(fib(190, 17, 5, 7, 0.05, 0.028, (r) => [(r() - 0.5) * 4.3, 0.5 + r() * 6.1, 0.42]), fm, S0, 23.5, 0, 0);
  const stopM = pbr('#c98a45', 0, 0.6, {emissive: '#ff9a1c', emissiveIntensity: 0}); H.hose([[22.2, 4.0, 0.46], [23.1, 4.18, 0.56], [24.0, 4.1, 0.58], [25.0, 4.3, 0.46]], 0.085, stopM, S0);
  const cr2 = mkCrack([[0.3, 7], [0.6, 6.4], [0.15, 5.7], [0.5, 5.0], [0.15, 4.35]], 23.5, 0.5, 0.12), cr3 = mkCrack([[0.15, 5.7], [-0.5, 5.3], [-0.8, 4.7]], 23.5, 0.49, 0.1); H.hose([[22.0, 4.5, 0.46], [22.7, 4.6, 0.56], [23.3, 4.5, 0.46]], 0.06, stopM, S0);
  // два куба тают на солнце
  const dish = (x) => H.turned([[0, 0.02], [2.6, 0.02], [2.9, 0.3], [2.98, 0.3], [2.95, 0.38], [2.8, 0.36], [2.5, 0.12], [0, 0.12]], 'steel', S0, x, 0, 0).scale.set(0.74, 1, 0.74); dish(33.6); dish(38.0);
  const mc = H.add(blob(2.05, 3, 0.05, 1, 1, 1, 1, 3), clear, S0, 33.6, 2, 0), mcB = block(3.2, 3.4, 3.0, clear, S0, 33.6, 0.14, 0), mp = H.grp(S0, 38.0, 0.14, 0); mc.visible = false; block(3.2, 3.4, 3.0, pyk, mp, 0, 0, 0);
  const coat = H.add(fib(700, 23, 0, 0, 0.1, 0.02, (r) => { const s = Math.floor(r() * 3), a = (r() - 0.5) * 3, b = r() * 3; return s === 0 ? [a, 0.2 + b, 1.53] : s === 1 ? [1.63, 0.2 + b, (r() - 0.5) * 2.7] : [a, 3.43, (r() - 0.5) * 3]; }), fm, mp); const pud = H.rod(1, 0.03, new THREE.MeshPhysicalMaterial({color: '#7cc4e2', roughness: 0.03, clearcoat: 1}), S0, 33.6, 0.17, 0, 'y', {seg: 48});
  // весы: холодильники против стального авианосца
  const carrier = (p, L, o = {}) => { const g = H.grp(p), w = L * 0.115, h = L * 0.075; const hs = [[-L / 2, -w * 0.32], [L * 0.3, -w * 0.4], [L * 0.44, -w * 0.18], [L / 2, 0], [L * 0.44, w * 0.18], [L * 0.3, w * 0.4], [-L / 2, w * 0.32]]; const hu = H.plate(hs, h, grey, g, 0, 0, 0, {b: L * 0.004}); hu.rotation.x = -Math.PI / 2; const dk = [[-L / 2, -w * 0.55], [L * 0.42, -w * 0.55], [L * 0.49, -w * 0.3], [L * 0.49, w * 0.3], [L * 0.42, w * 0.55], [-L / 2, w * 0.55]]; H.plate(dk, h * 0.16, greyD, g, 0, h * 1.12, 0, {b: L * 0.002}).rotation.x = -Math.PI / 2;
    H.bbox(L * 0.13, h * 0.9, w * 0.2, grey, g, L * 0.05, h * 1.75, -w * 0.42, {b: L * 0.004}); H.bbox(L * 0.07, h * 0.5, w * 0.16, grey, g, L * 0.055, h * 2.4, -w * 0.42, {b: L * 0.003}); H.rod(L * 0.004, h * 1.5, greyD, g, L * 0.05, h * 3.2, -w * 0.42); H.bbox(L * 0.8, h * 0.03, w * 0.05, 'white', g, -L * 0.02, h * 1.33, w * 0.08, {b: 0.001}); return g; };
  const SX = 52, SY = 8.2, AR = 3.7; H.turned([[0, 0], [2.2, 0], [2.3, 0.1], [2.3, 0.35], [1.2, 0.6], [0.35, 1.0], [0.24, 1.4], [0.24, 7.7], [0.4, 7.9], [0.4, 8.0]], 'brass', S0, SX, 0, -0.6); const bm = H.grp(S0, SX, SY, -0.2); H.plate([[-AR - 0.1, -0.1], [0, -0.32], [AR + 0.1, -0.1], [AR + 0.1, 0.1], [0, 0.32], [-AR - 0.1, 0.1]], 0.2, 'brass', bm, 0, 0, -0.1, {b: 0.05}); H.rod(0.28, 0.7, 'steel', bm, 0, 0, 0, 'z');
  const pans = [-1, 1].map((s) => { const g = H.grp(S0); H.turned([[0, 0], [1.6, 0], [2.15, 0.22], [2.2, 0.3], [2.1, 0.3], [1.6, 0.1], [0, 0.1]], 'brass', g, 0, -5.4, 0); for (const a of [0.5, 2.6, 4.7]) H.hose([[0, 0, 0], [Math.sin(a) * 2.1, -5.1, Math.cos(a) * 2.1]], 0.04, 'steel', g, {n: 4, rs: 8}); return g; });
  { const c = carrier(pans[1], 6.2); c.position.set(0, -5.25, 0); c.rotation.y = 0.75; H.bbox(2.2, 0.3, 0.7, 'woodDark', c, 0, 0.0, 0); c.children.forEach((e) => (e.position.y += 0.15)); }
  const units = Array.from({length: 7}, (_, i) => { const g = H.grp(pans[0]), k = i % 3; if (k === 0) { H.rod(0.42, 1.5, 'blue', g, 0, 0.42, 0, 'x'); H.rod(0.16, 0.5, 'steel', g, 0.3, 0.9, 0); H.ring(0.42, 0.04, 'chrome', g, 0.4, 0.42, 0, 'x'); H.ring(0.42, 0.04, 'chrome', g, -0.4, 0.42, 0, 'x'); } else if (k === 1) { H.bbox(1.2, 1.1, 0.8, 'white', g, 0, 0.55, 0); H.ring(0.34, 0.06, 'steel', g, 0, 0.55, 0.42, 'z'); for (let j = 0; j < 3; j++) H.bbox(0.62, 0.1, 0.05, 'black', g, 0, 0.55, 0.43).rotation.z = j * 1.05; } else { for (let j = 0; j < 3; j++) H.rod(0.17, 2.2, 'steel', g, 0, 0.18 + (j === 2 ? 0.3 : 0), j === 2 ? 0 : -0.18 + j * 0.36, 'x'); }
    const P_ = [[-0.7, 0.1, 0.5], [0.75, 0.1, 0.55], [0, 0.1, -0.75], [0, 0.98, 0.5], [-0.3, 1.05, -0.6], [0, 1.95, 0.0], [0.4, 0.98, -0.5]]; return {g, p: P_[i]}; });

  // ════ ОКЕАН. Авианосец: 1 ед. = 6 м, длина 100, стены 2 ед. (12 м)
  const sea = H.water(2600, 2000, S1, 0, 0, -500, {color: '#1f6f93', f: 0.42, a: 0.05});
  const SHIP = H.grp(S1), sagL = [], sagY = (x, s) => s * (2.4 - 11 * (x / 50) ** 2);
  const tube = (x0, x1, seg, p, solid) => { const s = new THREE.Shape([[-7.5, -4], [7.5, -4], [7.5, 6.6], [-7.5, 6.6]].map((a) => new THREE.Vector2(...a))); if (!solid) s.holes.push(new THREE.Path([[-5.5, 0.7], [-5.5, 4.6], [5.5, 4.6], [5.5, 0.7]].map((a) => new THREE.Vector2(...a)))); const g = new THREE.ExtrudeGeometry(s, {depth: x1 - x0, steps: seg, bevelEnabled: false}); g.rotateY(Math.PI / 2); g.translate(x0, 0, 0); const e = new THREE.Mesh(g, [solid ? hullM : M.cut, hullM]); e.castShadow = e.receiveShadow = true; p.add(e); return e; };
  const main = tube(-50, 40, 60, SHIP), bow = H.grp(SHIP), bowT = tube(40.03, 44, 3, bow), prow = tube(44.02, 52, 8, bow, true); { const p = prow.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const u = (p.getX(i) - 44) / 8; p.setZ(i, p.getZ(i) * (1 - 0.72 * u ** 2.2)); if (p.getY(i) < 0) p.setX(i, p.getX(i) - 2.5 * u); } prow.geometry.computeVertexNormals(); }
  const defo = (m) => sagL.push({m, b: m.geometry.attributes.position.array.slice()}); defo(main);
  const stripe = (x0, x1, z, w, m, p) => { const g = new THREE.BoxGeometry(x1 - x0, 0.14, w, Math.max(1, Math.round((x1 - x0) / 2)), 1, 1); g.translate((x0 + x1) / 2, 6.72, z); const e = new THREE.Mesh(g, m); e.receiveShadow = true; p.add(e); return e; };
  defo(stripe(-49, 39.9, 1, 9, greyD, SHIP)); for (let i = 0; i < 11; i++) { const e = stripe(-46 + i * 7.8, -42 + i * 7.8, 1, 0.5, M.white, SHIP); e.position.y = 0.16; defo(e); } defo(stripe(40.05, 44.6, 1, 9, greyD, bow)); defo(bowT); defo(prow);
  const rig = (g, x) => { g.userData.bx = x; g.userData.by = g.position.y; return g; }, riders = [];
  { const g = rig(H.grp(SHIP, 4, 6.65, -5.4), 4); H.bbox(13, 2.4, 2.4, grey, g, 0, 1.2, 0, {b: 0.15}); H.bbox(8, 1.8, 2, grey, g, 0.4, 3.2, 0, {b: 0.15}); H.bbox(4.6, 1.4, 1.7, 'white', g, 0.8, 4.7, 0, {b: 0.12}); H.bbox(4.0, 0.42, 1.8, 'black', g, 1.0, 4.85, 0.02, {b: 0.04}); H.rod(0.13, 5, greyD, g, 0, 7.6, 0); H.rod(0.07, 2.6, greyD, g, 0, 8.6, 0, 'x'); for (const x of [-4.2, -2.4]) H.turned([[0, 0], [0.7, 0], [0.62, 2.4], [0.5, 2.4], [0.5, 1], [0, 1]], greyD, g, x, 4.0, 0); riders.push(g); }
  const plane = (p, s) => { const g = H.grp(p), e = H.grp(g); e.scale.setScalar(s); const m = pbr('#4f6b58', 0.15, 0.5), f = H.turned([[0, -1.5], [0.05, -1.45], [0.13, -0.8], [0.2, 0.1], [0.2, 0.8], [0.15, 1.02], [0, 1.06]], m, e, 0, 0.32, 0, {rot: [0, 0, -Math.PI / 2], seg: 20}); H.bbox(0.55, 0.06, 3.4, m, e, 0.3, 0.27, 0, {b: 0.025}); H.bbox(0.3, 0.05, 1.1, m, e, -1.3, 0.38, 0, {b: 0.02}); H.bbox(0.34, 0.5, 0.06, m, e, -1.32, 0.6, 0, {b: 0.02}); H.add(new THREE.SphereGeometry(0.17, 16, 10), M.black, e, 0.05, 0.5, 0).scale.set(1.8, 0.8, 0.8); const pr = H.grp(e, 1.1, 0.32, 0); H.bbox(0.04, 1.1, 0.09, 'black', pr, 0, 0, 0, {b: 0.012}); for (const z of [-0.6, 0.6]) H.add(new THREE.SphereGeometry(0.1, 12, 8), M.rubber, e, 0.35, 0.09, z); return {g, pr}; };
  const planes = [[-44, 4.4], [-40, 4.4], [-36, 4.4], [-32, 4.4], [-28, 4.4], [-24, 4.4], [-46, -4.6], [-41, -4.6], [-36, -4.6]].map(([x, z]) => { const a = plane(SHIP, 1.3); a.g.position.set(x, 6.82, z); a.g.rotation.y = z > 0 ? 0.6 : -0.6; riders.push(rig(a.g, x)); return a; }); const fly = plane(SHIP, 1.3);
  // трюм: холодильники, трубы, холод по стенам (у среза)
  const hold = H.grp(SHIP); for (let i = 0; i < 5; i++) for (const z of [-3.9, 3.9]) { const g = H.grp(hold, 38.2 - i * 4, 0.72, z); H.bbox(2.6, 2.3, 1.9, 'white', g, 0, 1.15, 0, {b: 0.1}); H.ring(0.7, 0.11, 'steel', g, 1.33, 1.2, 0, 'x'); for (let j = 0; j < 3; j++) { const b = H.bbox(0.06, 1.2, 0.24, 'black', g, 1.36, 1.2, 0, {b: 0.02}); b.rotation.x = j * 1.05; } }
  for (const z of [-1.5, 0, 1.5]) H.rod(0.26, 60, z ? 'steel' : 'copper', hold, 10.5, 4.0, z, 'x'); H.bbox(60, 0.1, 10.6, greyD, hold, 9.5, 0.72, 0);
  const loop = [[40.2, 5.6, 6.5], [40.2, 5.6, -6.5], [40.2, 0.35, -6.5], [40.2, 0.35, 6.5], [40.2, 5.5, 6.5]]; for (const [y, z] of [[5.6, 6.5], [5.6, -6.5]]) H.rod(0.34, 0.2, 'steel', hold, 40.12, y, z, 'x'); for (const y of [5.6, 0.35]) H.rod(0.14, 13, 'steel', hold, 40.1, y, 0, 'z'); for (const z of [-6.5, 6.5]) H.rod(0.14, 5.25, 'steel', hold, 40.1, 2.97, z); const coldF = H.flow(loop, 34, 0.2, '#58c8ff', hold, {hot: 1.6, tension: 0.05});
  const slotRing = [-5, -2.5, 0, 2.5, 5].map((z) => H.rod(0.3, 0.16, 'steel', hold, 40.1, 5.6, z, 'x'));
  // торпеда: пенный след, столб воды, вмятина
  const TX = 4, wake = H.add(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), new THREE.MeshBasicMaterial({color: '#e9f7fb', transparent: true, opacity: 0.75, depthWrite: false}), S1, TX, 0.25, 0, {cast: false}); wake.userData.noLine = true; const torpedo = H.grp(S1, TX, 0.15, 0); H.turned([[0, -1.6], [0.18, -1.5], [0.4, -0.9], [0.42, 1.0], [0.3, 1.45], [0, 1.6]], greyD, torpedo, 0, 0, 0, {rot: [-Math.PI / 2, 0, 0]});
  const spr = Array.from({length: 520}, (_, i) => ({d: 0.55 * hs(i, 9), vx: (hs(i, 5) + hs(i, 10) - 1) * 6.5, vy: (4 + 21 * hs(i, 6)) * (1 - 0.75 * Math.abs(hs(i, 5) + hs(i, 10) - 1)), vz: 0.3 + hs(i, 7) * 4.5, s: 0.04 + hs(i, 8) * 0.06})), sprI = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), pbr('#eef9fd', 0, 0.3), 520); sprI.frustumCulled = false; sprI.castShadow = false; S1.add(sprI); const mist = H.vapor(S1, TX, 0.5, 9, {s: 5.5, n: 22, op: 0.95, v: 0.42});
  const dent = H.add(blob(1.5, 9, 0.3, 1.6, 1.25, 0.95, 0.12, 2), pbr('#8fa9b2', 0, 0.8, {flatShading: true}), SHIP, TX, 1.6, 7.45);
  const refS = carrier(S1, 38); refS.position.set(0, -0.9, 27); refS.traverse((e) => { e.userData.noLine = false; });
  [[-150, -240, 26], [120, -330, 34], [-20, -420, 30], [-260, -160, 20]].forEach(([x, z, s], i) => H.add(blob(s, 21 + i, 0.3, 1.5, 1.3, 0.75, 1, 2), pbr('#dcecf4', 0, 0.55, {flatShading: true}), S1, x, 1, z));
  { const r = rnd(77), L = []; for (let i = 0; i < 46; i++) { const g = blob(0.6 + r() * 1.6, 90 + i, 0.3, 1.4, 1.4, 0.35, 1, 1); const s = r() < 0.5; g.translate(s ? 60 + r() * 34 : 12 + r() * 70, 0.1, s ? -6 + r() * 34 : 14 + r() * 30); L.push(g); } H.add(mergeGeometries(L), pbr('#eaf5fa', 0, 0.4, {flatShading: true}), S1); } // битый лёд на воде

  // ════ МОДЕЛЬ НА ОЗЕРЕ: 1 ед. = 1,5 м (18 × 9 м → 12 × 6)
  const frame = (p, m) => { const g = H.grp(p), r = 0.11; for (const z of [-2.4, -0.8, 0.8, 2.4]) { H.rod(r, 10.8, m, g, 0, 3.6, z, 'x'); for (const x of [-5.4, 5.4]) { H.rod(r, 3.4, m, g, x, 1.9, z); H.add(new THREE.SphereGeometry(r * 1.5, 14, 10), m, g, x, 3.6, z); } } for (const x of [-5.4, -2.7, 0, 2.7, 5.4]) { H.rod(r, 4.8, m, g, x, 3.6, 0, 'z'); for (const z of [-2.4, 2.4]) H.rod(r, 3.4, m, g, x, 1.9, z); } for (const y of [0.4, 2.0]) for (const z of [-2.4, 2.4]) H.rod(r, 10.8, m, g, 0, y, z, 'x'); return g; };
  const MOD = H.grp(S2, 0, -0.5, 0); frame(MOD, 'steel'); const mIce = H.bbox(12, 3.9, 6, modM, MOD, 0, 1.95, 0, {b: 0.12});
  const hut = H.grp(MOD, 0.6, 3.95, 0); H.bbox(6.4, 0.24, 4.4, 'wood', hut, 0, 0.12, 0); const mot = H.grp(hut, 1.9, 0.95, 0.9); H.rod(0.62, 1.5, 'red', mot, 0, 0, 0, 'z'); for (let i = 0; i < 5; i++) H.ring(0.63, 0.05, 'red', mot, 0, 0, -0.55 + i * 0.27, 'z'); H.rod(0.1, 2.3, 'chrome', mot, 0, 0, 0.3, 'z'); H.bbox(1.3, 0.34, 1.4, 'iron', mot, 0, -0.62, 0);
  const pul = (x, y, r) => { const g = H.grp(hut, x, y, 2.15); H.ring(r, 0.09, 'iron', g, 0, 0, 0, 'z'); for (let i = 0; i < 4; i++) H.bbox(r * 2, 0.12, 0.08, 'iron', g, 0, 0, 0).rotation.z = i * 0.785; return g; }; const pA = pul(1.9, 0.95, 0.4), pB = pul(-1.0, 1.35, 1.0); H.hose([[1.9, 1.38, 2.15], [0.4, 1.9, 2.15], [-1.0, 2.38, 2.15]], 0.05, 'rubber', hut, {n: 10}); H.hose([[1.9, 0.52, 2.15], [0.4, 0.42, 2.15], [-1.0, 0.32, 2.15]], 0.05, 'rubber', hut, {n: 10}); H.rod(0.62, 1.9, 'blue', hut, -1.0, 1.2, 0.8, 'z'); H.bbox(1.7, 0.7, 1.6, 'iron', hut, -1.0, 0.55, 0.8); H.hose([[-1.0, 1.8, 0.4], [-1.0, 2.5, -0.4], [-2.4, 2.4, -1.2], [-3.0, 0.2, -1.2]], 0.13, 'copper', hut);
  const cl = [-2.4, 0.8, 2.4].map((z) => H.flow([[-6.1, 0.5, z], [-6.1, 4.02, z], [0, 4.02, z], [6.1, 4.02, z], [6.1, 0.5, z]], 22, 0.13, '#58c8ff', MOD, {hot: 1.6, tension: 0.02}));
  { const r = rnd(5), L = [], Q = []; for (let i = 0; i < 40; i++) { const g = blob(0.5 + r() * 1.3, 120 + i, 0.3, 1.3, 1.2, 0.7, 1, 1); const x = 2 + r() * 20; g.translate(x, -0.1, 25 - x * 0.62 + r() * 5); L.push(g); } H.add(mergeGeometries(L), pbr('#8b929a', 0, 0.9, {flatShading: true}), S2); for (let i = 0; i < 20; i++) { const g = blob(0.35 + r() * 0.6, 170 + i, 0.3, 1.3, 1.4, 0.35, 1, 1); g.translate(-9 + r() * 22, 0, 5 + r() * 7); Q.push(g); } H.add(mergeGeometries(Q), pbr('#eef7fb', 0, 0.4, {flatShading: true}), S2); }
  { const p = H.grp(S2, -13.5, 0.7, -1.5); for (let i = 0; i < 12; i++) H.bbox(0.85, 0.16, 3, 'wood', p, -5 + i * 0.95, 0, 0, {b: 0.03}); for (const x of [-4.5, 0, 4.5]) for (const z of [-1.2, 1.2]) H.rod(0.17, 3, 'woodDark', p, x, -0.5, z); }

  // ════ ДНО
  const F = (x, z) => 1.2 * vnoise(x * 0.12, 1, z * 0.12) - 0.6 + 7 * sm((-z - 14) / 40) * vnoise(x * 0.05, 7, z * 0.05);
  { const g = new THREE.PlaneGeometry(150, 110, 90, 70); g.rotateX(-Math.PI / 2); g.translate(0, 0, -14); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, F(p.getX(i), p.getZ(i))); g.computeVertexNormals(); kadd(g, 'silt', 0, 0, 0, {parent: S3, cast: false}); }
  const wr = H.grp(S3, 0, -0.1, 0); wr.rotation.set(0.12, 0.25, 0.14); frame(wr, rust); { const g = H.grp(wr, 2.2, 4.3, 0.6); H.rod(0.62, 1.5, rust, g, 0, 0, 0, 'z'); H.ring(0.95, 0.1, rust, g, -2.6, 0.45, 1, 'z'); for (let i = 0; i < 3; i++) H.bbox(1.8, 0.12, 0.08, rust, g, -2.6, 0.45, 1).rotation.z = i * 1.05; H.rod(0.1, 2, rust, g, -2.6, 0.45, 0.2, 'z'); H.bbox(5, 0.2, 2.6, 'woodDark', g, -1.4, -0.65, 0); }
  { const r = rnd(9), L = []; for (let i = 0; i < 44; i++) { const g = blob(0.3 + r() * 1.0, 220 + i, 0.3, 1.3, 1.2, 0.7, 1, 1), x = (r() - 0.5) * 38, z = 13 - r() * 30; g.translate(x, F(x, z) + 0.05, z); L.push(g); } for (let i = 0; i < 16; i++) { const x = -9 + i * 1.25 + hs(i, 1), z = 9.5 + 2.5 * hs(i, 2), g = blob(0.35 + 0.75 * hs(i, 3), 270 + i, 0.3, 1.3, 1.2, 0.7, 1, 1); g.translate(x, F(x, z) + 0.05, z); L.push(g); } H.add(mergeGeometries(L), pbr('#6d766f', 0, 0.95, {flatShading: true}), S3); }
  const weeds = Array.from({length: 46}, (_, i) => { const r = rnd(400 + i * 3); r(); const x = (r() - 0.5) * 34, z = 11 - r() * 24, e = kadd(new THREE.ConeGeometry(0.13 + r() * 0.1, 1, 5, 1).translate(0, 0.5, 0), 'weed', x, F(x, z) - 0.1, z, {parent: S3}); e.scale.y = 1.2 + r() * 2.6; e.visible = Math.abs(x) > 6 && z < 4 || z < -5; return e; });
  const wc = '#2b7f86', bgS = new THREE.Mesh(new THREE.SphereGeometry(95, 32, 20), new THREE.ShaderMaterial({side: 2, fog: false, depthWrite: true, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 vP; void main(){ float h = normalize(vP).y; gl_FragColor = vec4(mix(vec3(.02,.17,.2), vec3(.22,.62,.62), smoothstep(-.05,.75,h)), 1.); }'})); bgS.userData.noLine = true; S3.add(bgS);
  const rays = [-9, -3, 4, 11].map((x, i) => { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.8 + i * 0.2, 3.0 + i * 0.4, 40, 20, 1, true), new THREE.MeshBasicMaterial({color: '#bff2ea', transparent: true, opacity: 0.07, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, fog: false})); e.position.set(x, 17, -9 - i * 2); e.rotation.z = 0.28; e.userData.noLine = true; S3.add(e); return e; });
  const bub = H.flow([[1.6, 4, 0.8], [1.9, 9, 0.6], [1.4, 15, 0.4], [2.0, 24, 0]], 16, 0.13, '#d8fbf6', S3, {j: 0.5, op: 0.7});

  const D = new THREE.Object3D(), v1 = V([0, 0, 0]), off = V([0, 0, 0]);
  // полёт пули: k<hit — летит, потом отскок и лежит на столе
  const bullet = (g, tr, k, hit, from, H0, to, up, tumble) => { const d = v1.copy(H0).sub(from).normalize(); tr.visible = k > 0.001 && k < hit; if (k < hit) { const u = k / hit; g.position.lerpVectors(from, H0, u); g.position.addScaledVector(d, -0.75); g.quaternion.setFromUnitVectors(UP, d); tr.position.copy(g.position).addScaledVector(d, -3.1); tr.quaternion.setFromUnitVectors(UP, d); }
    else { const u = Math.min(1, (k - hit) / (1 - hit)), e = 1 - (1 - u) ** 1.6; g.position.lerpVectors(H0, to, e); g.position.y = lerp(H0.y, to.y, u * u) + up * 4 * u * (1 - u); g.quaternion.setFromUnitVectors(UP, d); D.rotation.set((1 - u) * tumble + Math.PI / 2, 0.8 * u, (1 - u) * 2); g.quaternion.slerp(D.quaternion, sm(u * 3)); } g.visible = k > 0.001; };
  const FR1 = V([0.5, 3.6, 6.2]), TO1 = V([2.6, 0.34, 6.0]), FR2 = V([-3.5, 4.4, 19]), TO2 = V([-5.4, 0.34, -5.5]);

  const animate = (q) => {
    const t = q.t ?? 0, set = Math.round(q.set ?? 0), dt = Math.max(0, 1); [S0, S1, S2, S3].forEach((g, i) => (g.visible = i === set)); NAT.visible = set === 0 || set === 2; if (set === 0) { NAT.position.set(20, -20, -30); NAT.scale.setScalar(1.6); } else { NAT.position.set(0, 0, 0); NAT.scale.setScalar(1); }
    // тень: своё место и размах для каждого места действия
    if (sun) { const sp = [46, 62, 20, 20][set], fx = set === 0 ? 22 : 0; off.copy(sun.position).sub(sun.target.position).normalize().multiplyScalar(set < 2 ? 170 : 60); sun.target.position.set(fx, 0, 0); sun.position.copy(sun.target.position).add(off); const c = sun.shadow.camera; Object.assign(c, {left: -sp, right: sp, top: sp, bottom: -sp, near: 1, far: 420}); c.updateProjectionMatrix(); sun.shadow.normalBias = 0.02 + sp * 0.0014; sun.target.updateMatrixWorld(); }
    lakeW.userData.setT(t); sea.userData.setT(t); clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (1.8 + 0.4 * i); });
    if (set === 0) {
      const b1 = q.b1 ?? 0, b2 = q.b2 ?? 0; bullet(B1, trail[0], b1, 0.5, FR1, HIT1, TO1, 1.3, 14); bullet(B2, trail[1], b2, 0.3, FR2, HIT2, TO2, 0.4, 5);
      const h1 = Math.max(0, (b1 - 0.5) / 0.5); crater.visible = crat2.visible = h1 > 0; chips.forEach((c, i) => { c.e.visible = h1 > 0; const s = h1 * 1.5, y = 3.4 + c.vy * s - 6.5 * s * s, y0 = 0.12, L = c.vy + Math.sqrt(c.vy * c.vy + 26 * 3.28), tl = L / 13, u = Math.min(s, tl); c.e.position.set(0.6 + c.vx * u, Math.max(y0, 3.4 + c.vy * u - 6.5 * u * u), 2.15 + c.vz * u); c.e.rotation.set(u * 6 + i, u * 5, i); });
      const h2 = Math.max(0, (b2 - 0.3) / 0.7); solid.visible = h2 <= 0; shards.forEach((s) => { s.m.visible = h2 > 0; const T0 = h2 * 1.7, g = 13, a = s.o.y - s.fl, tl = (s.v.y + Math.sqrt(s.v.y ** 2 + 2 * g * Math.max(0, a))) / g, u = Math.min(T0, tl); s.m.position.set(s.o.x + s.v.x * u, s.o.y + s.v.y * u - g * u * u / 2, s.o.z + s.v.z * u); s.m.rotation.set(s.a[0] * u, s.a[1] * u, s.a[2] * u); });
      const sw = q.saw ?? 0, wl = sm(sw / 0.05 + 1), fl = sm((sw - 0.15) / 0.75); jw.scale.y = wl; jd.visible = fl > 0.02; jd.scale.y = Math.max(0.02, fl); jd.position.y = 4.81 + 0.39 * fl; scoop.rotation.z = 0.12 + 0.5 * sm(sw / 0.2) * (1 - 0.7 * sm((sw - 0.88) / 0.12)); heap.scale.setScalar(1 - 0.65 * fl); heap.position.x = 0.2 - 0.5 * fl;
      for (let i = 0; i < NG; i++) { const s0 = 0.08 + 0.72 * (i + 2 * hs(i, 3)) / NG, u = (sw - s0) / 0.13, r1 = hs(i, 1) - 0.5, r2 = hs(i, 2) - 0.5, on = u > 0 && u < 1; D.position.set(9.3 - 1.0 * u + r1 * (0.5 + 1.1 * u) - 0.3, 8.6 - 3.3 * u * u - 0.2 * u, r2 * (1 + 1.6 * u)); D.rotation.set(i + u * 5, i * 2, u * 7); D.scale.setScalar(on ? 1 : 1e-4); D.updateMatrix(); grains.setMatrixAt(i, D.matrix); } grains.instanceMatrix.needsUpdate = true;
      const c1 = q.cr1 ?? 0, sp = sm((c1 - 0.72) / 0.28); cr1(Math.min(1, c1 / 0.7), 1 - sm(sp / 0.3)); hl.position.x = 17 - 0.42 * sp; hr.position.x = 17 + 0.42 * sp; hl.rotation.z = 0.05 * sp; hr.rotation.z = -0.05 * sp;
      const c2 = q.cr2 ?? 0; cr2(Math.min(1, c2 / 0.5)); cr3(Math.min(1, Math.max(0, (c2 - 0.28) / 0.3))); stopM.emissiveIntensity = 0.9 * sm((c2 - 0.5) / 0.15) * (1 - 0.6 * sm((c2 - 0.8) / 0.2));
      const m = q.mt ?? 0, k = 1 - 0.86 * m; mcB.scale.set(1 - 0.55 * m, k, 1 - 0.55 * m); mcB.position.y = 0.14 + 1.7 * k; pud.scale.set(0.4 + 1.4 * Math.sqrt(m), 1, 0.4 + 1.4 * Math.sqrt(m)); mp.scale.setScalar(1 - 0.05 * m); coat.scale.setScalar(0.965 + 0.045 * sm(m * 1.6));
      const sc = q.sc ?? 0, N = units.length; let w = 0; units.forEach((u, i) => { const a = Math.min(1, Math.max(0, sc * (N + 0.6) - i)), e = 1 - (1 - a) ** 2; w += sm((a - 0.7) / 0.3); u.g.position.set(u.p[0], -5.3 + u.p[1] + 15 * (1 - e), u.p[2]); u.g.visible = a > 0; u.g.rotation.y = i * 0.35; });
      const tilt = 0.21 - 0.42 * sm(w / N * 1.02), wob = 0.012 * Math.sin(t * 2.1); bm.rotation.z = -tilt + wob; pans.forEach((p, i) => { const s = i ? 1 : -1; p.position.set(SX + s * AR * Math.cos(bm.rotation.z), SY + s * AR * Math.sin(bm.rotation.z), -0.2); });
    }
    if (set === 1) {
      const s = sm(q.sag ?? 0); sagL.forEach(({m, b}) => { if (m.userData.s === s) return; m.userData.s = s; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.array[i * 3 + 1] = b[i * 3 + 1] + sagY(b[i * 3], s); p.needsUpdate = true; m.geometry.computeVertexNormals(); });
      riders.forEach((g) => { g.position.y = g.userData.by + sagY(g.userData.bx, s); g.rotation.z = Math.atan(-s * 22 * g.userData.bx / 2500); });
      const o = sm(q.open ?? 0); bow.position.set(6 * o + 40 * o * o, 0, -70 * o * o); bow.visible = o < 0.999; hold.visible = o > 0.001; hold.position.y = 0;
      SHIP.position.y = 0.12 * Math.sin(t * 0.7); const cd = q.cold ?? 0; coldF(t * 0.12, cd); slotRing.forEach((e) => (e.visible = true));
      const g = q.go ?? 0; { const u = g, x = -20 + 46 * u + 110 * u * u, y = 6.82 + 30 * Math.max(0, u - 0.42) ** 1.5; fly.g.visible = u < 0.995; fly.g.position.set(x, y, 2.4); fly.g.rotation.z = 0.22 * sm((u - 0.4) / 0.2); fly.pr.rotation.x = t * 23; }
      const tp = q.torp ?? 0, z = lerp(74, 8.6, Math.min(1, tp / 0.5)), h = Math.max(0, (tp - 0.5) / 0.5); torpedo.visible = tp > 0.001 && tp < 0.5; torpedo.position.z = z; wake.visible = tp > 0.001 && h < 0.98; wake.position.z = z + 1.2; wake.scale.set(1.1, 1, Math.max(0.1, 74 - z)); wake.material.opacity = 0.7 * (1 - sm(h * 1.4)); dent.visible = h > 0.02; dent.scale.setScalar(Math.max(0.01, sm(h * 6)));
      spr.forEach((a, i) => { const u = Math.max(0, h * 2.6 - a.d), y = 0.3 + a.vy * u - 9 * u * u; D.position.set(TX + a.vx * u, y, 8.4 + a.vz * u); D.quaternion.setFromUnitVectors(UP, v1.set(a.vx, a.vy - 18 * u, a.vz).normalize()); const k = u > 0 && y > 0 ? a.s * Math.min(1, u * 6) : 1e-4; D.scale.set(k, k * 3.2, k); D.updateMatrix(); sprI.setMatrixAt(i, D.matrix); }); sprI.instanceMatrix.needsUpdate = true; mist(t, sm(h * 8) * (1 - sm((h - 0.45) / 0.55)));
      refS.position.x = q.ref ?? 44; refS.position.y = -0.9 + 0.12 * Math.sin(t * 0.9 + 1);
    }
    if (set === 2) {
      const m = q.mm ?? 0, k = 1 - Math.min(1, m / 0.72), sink = sm((m - 0.66) / 0.34); mIce.visible = k > 0.03; mIce.scale.set(0.9 + 0.1 * k, Math.max(0.03, k), 0.82 + 0.18 * k); mIce.position.y = 1.95 * k; MOD.position.y = -0.5 + 0.06 * Math.sin(t * 1.1) - 7.5 * sink; MOD.rotation.set(0.12 * sink, 0, 0.03 * m + 0.16 * sink);
      const c = q.cool ?? 0; cl.forEach((f, i) => f(t * 0.16 + i * 0.3, c)); const on = q.on ?? 1; pA.rotation.z = -t * 5 * on; pB.rotation.z = -t * 2 * on; mot.position.y = 0.95 + 0.012 * Math.sin(t * 40) * on;
    }
    if (set === 3) { scene.fog.color.set(wc); scene.fog.near = 12; scene.fog.far = 62; weeds.forEach((e, i) => { e.rotation.z = 0.16 * Math.sin(t * 0.9 + i); e.rotation.x = 0.1 * Math.cos(t * 0.7 + i * 2); }); rays.forEach((e, i) => (e.material.opacity = 0.05 + 0.025 * Math.sin(t * 0.8 + i * 1.7))); bub(t * 0.22, 1); } else { scene.fog.near = FOG[0]; scene.fog.far = FOG[1]; }
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
