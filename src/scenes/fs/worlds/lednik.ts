// @ts-nocheck
// Мир «Ледник» (19.12, «ШТА?!»): деревенский двор, 1 ед. = 1 м. Постоянный разрез по z=0 (как «Погреб»).
// В центре — бревенчатый сруб-ледник над ямой 3,5 м: лёд блоками 0,5 м, щели со снегом, по бокам и сверху опилки,
// под льдом гравий и сток, над опилками — дощатый пол с бидонами, крынками и бочонком кваса.
// Сзади — пруд (лёд с распилом, проруби), сани с блоками, дом с дымом, деревья, ели, холмы.
// q: t, winter (0 лето .. 1 зима), pcut (распил на пруду), take (проруби), load (блоки на санях 0..1),
//    fill (слои льда 0..5), gap (снег в щелях 0..1), saw (опилки 0..1), floor (пол и еда 0..1),
//    tOut, tIn (градусники, °C), therm (видимость градусников 0..1), heat (стрелки жары 0..1), lens (лупа 0..1),
//    melt (капли талой воды 0..1), skin (корка снаружи 0..1)
import * as THREE from 'three';
import {makeKit, cutFace, hills, fence, house, rnd, sm, lerp, hash3, vnoise} from '../kit';

export const NEAR = 0.3;
const cl = (v) => Math.min(1, Math.max(0, v));
const DS = THREE.DoubleSide;
const PX = 4, PZ = -26, PRX = 11, PRZ = 6.5; // пруд
const pondK = (x, z) => ((x - PX) / PRX) ** 2 + ((z - PZ) / PRZ) ** 2;
export function S(x, z) {
  const k = pondK(x, z), dip = k < 1.6 ? -0.9 * sm((1.6 - k) / 0.9) : 0;
  return dip + 0.1 * vnoise(x * 0.3, 2, z * 0.3) * sm((-z - 6) / 4) + 2.5 * sm((-z - 40) / 25) * (0.5 + 0.5 * Math.sin(x * 0.05 + 1));
}
const LV = [null, -0.35, -1.4, -3.0, -4.4, -7, -30];
const LAYERS = ['soil', 'loam', 'clay', 'sand', 'gravelL', 'rock'];
const bound = (k, x) => (k === 0 ? 0 : LV[k] + 0.07 * Math.sin(x * 0.8 + k * 1.7));
const IX = 6, IZ = 7, IL = 5, BP = 0.56, IY0 = -3.15, IX0 = -IX * BP / 2; // блоки льда
const BOT = -3.5; // дно ямы

export const T = {
  lednik: [0, 2.6, -1], ice: [0.4, -1.6, 0.05], saw: [-1.2, 0.05, 0.05], sideSaw: [1.9, -2.2, 0.05], gravel: [-0.8, -3.35, 0.05],
  drain: [0.15, -4.2, 0.05], snowGap: [-0.28, -2.2, 0.05], pond: [PX - 2, -0.1, PZ + 2], sled: [8.5, 0.8, -9], milk: [-1.2, 0.9, -1.2],
  kvass: [1.3, 0.9, -1.6], tOut: [-4.1, 1.5, -0.3], tIn: [-0.7, 1.4, -4.0], house: [-13, 4, -18], skin: [-1.68, -0.6, 0.05],
};
export const CAMS = {
  wide: {pos: [4, 4.2, 21], look: [1.2, 0.2, -8], fov: 42},
  pond: {pos: [5.5, 4.2, -13], look: [3, 0.2, -26], fov: 42},
  sled: {pos: [12, 3.6, 1], look: [5, 0.2, -10], fov: 42},
  yard: {pos: [11, 4.5, -1], look: [5, -0.5, -18], fov: 42},
  cut2: {pos: [0, -1.2, 8.6], look: [0, -1.5, -2], fov: 42},
  cut: {pos: [0, -1.1, 10], look: [0, -1.4, -2], fov: 42},
  cutHi: {pos: [0.3, 0.9, 10.5], look: [0, -0.7, -2], fov: 42},
  top: {pos: [0.2, 1.4, 6.2], look: [0, -0.1, -1.5], fov: 42},
  lens: {pos: [-1.1, 0.35, 3.4], look: [-1.0, 0.1, -1], fov: 42},
  heat: {pos: [0, 0.6, 16], look: [0, -0.5, -2], fov: 42},
  drain: {pos: [0, -2.7, 6.5], look: [0, -3.4, -1], fov: 42},
  food: {pos: [0.8, 1.5, 6.6], look: [0, 0.9, -2], fov: 42},
  therm: {pos: [-2.6, 1.7, 8.5], look: [-2.4, 1.2, -2], fov: 42},
  choice: {pos: [3.5, 3.2, 17], look: [0.6, 0.2, -5], fov: 42},
  cover: {pos: [-6.5, 1.6, 9.5], look: [0, -0.6, -2], fov: 42},
};
export const ORBITS = {
  hook: {c: [0, -0.6, -2], r: [15, 11], h: [4.2, 1.6], a: [-55, -25], fov: 42},
  mid: {c: [0, -0.6, -2], r: [11.5, 11.5], h: [2.0, 1.6], a: [25, -15], fov: 42},
  fin: {c: [0, -0.6, -2], r: [11, 15], h: [1.6, 4.2], a: [15, -55], fov: 42},
};

const arrowGeo = (len, w) => { const s = new THREE.Shape(), hw = w / 2, hl = w * 1.1; s.moveTo(0, -hw * 0.45); s.lineTo(len - hl, -hw * 0.45); s.lineTo(len - hl, -hw); s.lineTo(len, 0); s.lineTo(len - hl, hw); s.lineTo(len - hl, hw * 0.45); s.lineTo(0, hw * 0.45); s.closePath(); return new THREE.ShapeGeometry(s); };
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return {t, c}; };

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 90; scene.fog.far = 260; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -30; c.right = 30; c.top = 30; c.bottom = -30; c.far = 140; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, {soil: '#6b4a36', loam: '#8a6346', clay: '#b9805a', sand: '#d6b884', gravelL: '#9a9488', rock: '#8a8fa6', grass: '#86b85a',
    log: '#9a6b45', logEnd: '#d9b183', plank: '#b8875a', iceB: '#a9d8f0', iceB2: '#9fd0ec', iceB3: '#b7e0f3', iceB4: '#a3d3e9', snowF: '#f3f6fa', gravel: '#a8a296', milk: '#b9c2cc', krinka: '#b5653f',
    cloth: '#f1ebdc', meat: '#b8544a', board: '#fbf6ec', runner: '#7a5236', pondW: '#2f6c9e', cutL: '#5a7f9c'});
  const {add, box, cyl, blob, tree, fir, cloud, smoke, M} = K;

  // ── разрез земли и поверхность (за плоскостью z=0, с дырой под ледник)
  cutFace(K, LAYERS, bound, -60, 60, [{x0: -2.5, x1: 2.5, y0: BOT - 0.02, y1: 0.5}], 0, 0.25);
  { const xs = [], zs = []; for (let x = -60; x <= 60 + 1e-6; x += 0.5) xs.push(x); for (let z = 0; z >= -70 - 1e-6; z -= z > -8 ? 0.5 : 1.0) zs.push(z);
    const P = [], I = []; for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) P.push(xs[i], S(xs[i], zs[j]) + (j > 0 && Math.abs(xs[i]) > 3 ? (hash3(i, j, 3) - 0.5) * 0.08 : 0), zs[j]);
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const cx = (xs[i] + xs[i + 1]) / 2, cz = (zs[j] + zs[j + 1]) / 2; if (Math.abs(cx) < 2.5 && cz > -4.5) continue;
      const a = j * xs.length + i, b = a + 1, c = a + xs.length, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const ng = g.toNonIndexed(); ng.computeVertexNormals();
    const m = new THREE.Mesh(ng, M('grass')); m.receiveShadow = true; scene.add(m); }
  const grassM = M('grass'), grassC = grassM.color.clone(), snowC = new THREE.Color('#eef2f7');
  const hillMs = ['hillMid', 'hillFar'].map((r) => { const m = M(r); return {m, c: m.color.clone()}; });
  hills(K, 'hillMid', -69.5, -110, (x, z) => S(x, -69.5) + 7 * sm((-z - 69.5) / 30) * (0.55 + 0.45 * Math.sin(x * 0.07 + 0.8)) + vnoise(x * 0.12, 0, z * 0.12), 3);
  hills(K, 'hillFar', -105, -200, (x, z) => 4 + 20 * sm((-z - 105) / 60) * (0.55 + 0.45 * Math.sin(x * 0.04 + 2.5)) + 2 * vnoise(x * 0.06, 3, z * 0.06), 6);
  { const r = rnd(3); for (let i = 0, n = 0; i < 400 && n < 26; i++) { const x = lerp(-30, 30, r()), y = lerp(-8, -0.6, r()), rr = 0.12 + r() * 0.22; if (x > -3.2 && x < 3.2 && y > BOT - 1.4) continue; add(blob(rr, n, 0.25, 1.3, 1.3, 0.8, 0.5), 'stone', x, y, 0.03, {cast: false, rot: [0, 0, r() * 3]}); n++; } }

  // ── сруб: бревенчатые стены от дна ямы до 2 м над землёй (боковые и задняя), торцы на срезе
  const LR = 0.17, LS = 0.33, WX = 2.32, WZ = -4.3;
  for (let y = BOT + LR; y < 2.05; y += LS) {
    for (const s of [-1, 1]) { cyl(LR, LR, 4.28, 'log', s * WX, y, -2.17, {seg: 9, rot: [Math.PI / 2, 0, 0]});
      add(new THREE.CircleGeometry(LR * 0.92, 9), 'logEnd', s * WX, y, 0.0, {cast: false}); add(new THREE.RingGeometry(LR * 0.45, LR * 0.52, 9), 'log', s * WX, y, 0.012, {cast: false}); }
    cyl(LR, LR, 2 * WX + 0.5, 'log', 0, y + LS / 2, WZ, {seg: 9, rot: [0, 0, Math.PI / 2]});
  }
  // крыша: два ската, конёк вдоль z, фронтон сзади; снег на скатах
  const RW = 2.95, RY0 = 2.0, RY1 = 3.7, rang = Math.atan2(RY1 - RY0, RW), rlen = Math.hypot(RW, RY1 - RY0) + 0.25;
  const roofSnow = [];
  for (const s of [-1, 1]) { const cx = s * RW / 2, cy = (RY0 + RY1) / 2 + 0.06;
    const m = box(rlen, 0.12, 4.9, 'plank', cx, cy, -2.45, {r: 0.03}); m.rotation.z = -s * rang;
    const nx = s * Math.sin(rang), ny = Math.cos(rang); const sn = box(rlen - 0.3, 0.2, 4.6, 'snowF', cx + nx * 0.2, cy + ny * 0.2, -2.5, {r: 0.08, cast: false}); sn.rotation.z = -s * rang; roofSnow.push(sn);
  }
  { const sh = new THREE.Shape(); sh.moveTo(-WX, 0); sh.lineTo(WX, 0); sh.lineTo(0, RY1 - RY0 - 0.08); sh.closePath(); add(new THREE.ExtrudeGeometry(sh, {depth: 0.2, bevelEnabled: false}), 'plank', 0, RY0, WZ - 0.1, {}); }
  // вытяжка на крыше и дверь сбоку
  box(0.36, 1.0, 0.36, 'plank', 0.9, 3.55, -2.6, {r: 0.02}); box(0.6, 0.08, 0.6, 'plank', 0.9, 4.1, -2.6, {r: 0.02});
  const ventSnow = box(0.5, 0.1, 0.5, 'snowF', 0.9, 4.2, -2.6, {r: 0.03, cast: false});
  box(0.08, 1.75, 1.0, 'door', WX + 0.24, 0.95, -2.6, {r: 0.02}); box(0.05, 0.05, 0.4, 'metal', WX + 0.3, 1.0, -2.3, {r: 0.01});
  box(0.5, 0.15, 1.3, 'stone', WX + 0.5, 0.06, -2.6, {r: 0.03});

  // ── яма: гравий на дне, сток вниз, лёд блоками, снег в щелях, опилки, пол с едой
  box(4.3, 0.32, 4.1, 'gravel', 0, BOT + 0.16, -2.12, {r: 0.03});
  { const r = rnd(17); for (let i = 0; i < 26; i++) add(blob(0.05 + r() * 0.05, 400 + i, 0.3, 1.4, 1.2, 0.8, 1, 0), 'pebble', -2.05 + r() * 4.1, BOT + 0.05 + r() * 0.24, 0.03, {cast: false}); }
  cyl(0.11, 0.11, 1.2, 'gravelL', 0.15, BOT - 0.6, -0.6, {seg: 10, open: true, mat: {side: DS}});
  box(0.22, 1.2, 0.02, 'dark', 0.15, BOT - 0.6, -0.6, {cast: false, r: 0.005});
  const blocks = []; const r0 = rnd(5);
  const bGeo = K.rbox(0.5, 0.52, 0.5, 0.04);
  for (let l = 0; l < IL; l++) for (let k = 0; k < IZ; k++) for (let i = 0; i < IX; i++) {
    const x = IX0 + (i + 0.5) * BP + (r0() - 0.5) * 0.02, y = IY0 + (l + 0.5) * BP, z = -0.04 - 0.25 - k * BP;
    const m = add(bGeo, ['iceB', 'iceB2', 'iceB3', 'iceB4'][(i + l * 3 + k * 2) % 4], x, y, z, {mat: {smooth: false, rough: 0.3}}); m.rotation.y = (r0() - 0.5) * 0.04; blocks.push({m, l, y0: y}); }
  const gapM = new THREE.MeshStandardMaterial({color: '#eef4f8', roughness: 1, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.1});
  const gapBox = new THREE.Mesh(new THREE.BoxGeometry(IX * BP - 0.08, 1, IZ * BP - 0.1), gapM); gapBox.position.set(0, 0, -0.09 - (IZ * BP - 0.1) / 2); scene.add(gapBox);
  // опилки: текстура с крапом
  const sawTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d9a764'; g.fillRect(0, 0, w, h); const r = rnd(77);
    for (let i = 0; i < 900; i++) { const c = ['#c58f4c', '#e8bf80', '#b77d3e', '#f0d09a'][i % 4]; g.fillStyle = c; g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 3); g.fillRect(-3 - r() * 3, -1, 6 + r() * 6, 1.6 + r()); g.restore(); } }).t;
  sawTex.wrapS = sawTex.wrapT = THREE.RepeatWrapping; sawTex.repeat.set(2, 2);
  const sawM = new THREE.MeshStandardMaterial({map: sawTex, roughness: 1, flatShading: true});
  const sideSaw = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1, 4.0), sawM); m.position.set(s * (IX * BP / 2 + 0.2), 0, -0.035 - 2.0); m.castShadow = m.receiveShadow = true; scene.add(m); return m; });
  const SAW0 = IY0 + IL * BP + 0.03, SAW1 = 0.3; // верхний слой опилок
  const topSaw = new THREE.Mesh(new THREE.BoxGeometry(4.12, 1, 4.0), sawM); topSaw.position.set(0, 0, -0.03 - 2.0); topSaw.castShadow = topSaw.receiveShadow = true; scene.add(topSaw);
  const sawCrumbs = new THREE.Group(); scene.add(sawCrumbs);
  { const r = rnd(23); for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(blob(0.12 + r() * 0.1, 500 + i, 0.3, 1.4, 1.3, 0.45, 1.1, 0), sawM); m.position.set(-1.9 + r() * 3.8, 0, -0.25 - r() * 3.7); m.castShadow = true; sawCrumbs.add(m); } }
  // пол над опилками и еда
  const floorG = new THREE.Group(); scene.add(floorG);
  for (let i = 0; i < 9; i++) box(0.44, 0.07, 4.05, 'plank', -1.95 + i * 0.487, 0.0, -2.08, {parent: floorG, r: 0.015});
  const food = [];
  const lathe = (pts, role, x, y, z, seg = 14) => { const m = add(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg), role, x, y, z, {parent: floorG, mat: {smooth: true, side: DS}}); food.push(m); return m; };
  for (const [x, z] of [[-1.55, -1.0], [-0.95, -1.5], [-1.5, -2.2]]) { lathe([[0, 0], [0.2, 0], [0.21, 0.42], [0.17, 0.5], [0.1, 0.56], [0.1, 0.66], [0.13, 0.68], [0, 0.69]], 'milk', x, 0.04, z, 16); }
  for (const [x, z] of [[-0.25, -0.9], [0.15, -1.15], [-0.15, -1.6], [0.35, -2.4]]) { lathe([[0, 0], [0.09, 0], [0.13, 0.08], [0.15, 0.2], [0.1, 0.3], [0.09, 0.36], [0.11, 0.38], [0, 0.38]], 'krinka', x, 0.04, z, 12);
    const c = add(new THREE.CircleGeometry(0.1, 10), 'cloth', x, 0.425, z, {parent: floorG, rot: [-Math.PI / 2, 0, 0], cast: false}); food.push(c); }
  { const b = cyl(0.3, 0.3, 0.62, 'barrel', 1.3, 0.35, -1.6, {parent: floorG, seg: 14}); food.push(b); for (const y of [0.12, 0.58]) food.push(cyl(0.315, 0.315, 0.05, 'dark', 1.3, y, -1.6, {parent: floorG, seg: 14}));
    food.push(cyl(0.04, 0.04, 0.12, 'woodDark', 1.3, 0.2, -1.28, {parent: floorG, seg: 6, rot: [Math.PI / 2, 0, 0]})); }
  // полка у задней стены: окорок и кусок мяса на крюках, корзина
  box(1.8, 0.06, 0.32, 'plank', 1.0, 0.95, WZ + 0.36, {parent: floorG}); food.push(...[0.6, 1.4].map((x) => add(blob(0.2, 700 + x, 0.2, 1.3, 1, 1.4, 0.9), 'meat', x, 1.25, WZ + 0.5, {parent: floorG})));
  for (const x of [0.6, 1.4]) food.push(cyl(0.012, 0.012, 0.25, 'metal', x, 1.55, WZ + 0.5, {parent: floorG, seg: 4}));
  box(1.8, 0.05, 0.05, 'woodDark', 1.0, 1.68, WZ + 0.5, {parent: floorG});

  // ── градусники: столб снаружи и доска на задней стене
  const thermo = (x, y, z, ry) => { const {t, c} = canvasTex(200, 330, () => {}); const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
    box(0.62, 0.98, 0.05, 'woodDark', 0, 0, -0.035, {parent: g, r: 0.02});
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.9), new THREE.MeshBasicMaterial({map: t})); face.position.z = 0.0; g.add(face);
    let last = null; const draw = (v) => { const r = Math.round(v); if (r === last) return; last = r; const ctx = c.getContext('2d'); ctx.fillStyle = '#fbf6ec'; ctx.fillRect(0, 0, 200, 330);
      ctx.strokeStyle = '#3a3f4c'; ctx.lineWidth = 6; ctx.strokeRect(5, 5, 190, 320);
      ctx.fillStyle = '#e8edf2'; ctx.fillRect(38, 40, 26, 230); ctx.beginPath(); ctx.arc(51, 280, 24, 0, 7); ctx.fillStyle = '#d8382e'; ctx.fill();
      const h = Math.max(0, Math.min(1, (r + 10) / 50)) * 220; ctx.fillRect(43, 270 - h, 16, h + 5);
      ctx.fillStyle = '#2d3038'; for (let i = 0; i <= 5; i++) ctx.fillRect(68, 50 + i * 44, 14, 4);
      ctx.font = 'bold 64px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = r >= 15 ? '#d0482e' : '#2f6fc4'; ctx.fillText((r > 0 ? '+' : '') + r + '°', 140, 190); t.needsUpdate = true; };
    if (ry === 0 && z > -1) { cyl(0.06, 0.06, 1.5, 'woodDark', 0, -1.15, -0.1, {parent: g, seg: 6}); }
    return {g, draw}; };
  const tOut = thermo(-4.1, 1.5, -0.3, 0), tIn = thermo(-0.7, 1.4, WZ + 0.22, 0);

  // ── стрелки жары, лупа с опилкой, капли, корка
  const cutG = new THREE.Group(); cutG.position.z = 0.06; scene.add(cutG);
  const hotM = new THREE.MeshBasicMaterial({color: '#f07a3c', side: DS, transparent: true, opacity: 0.92, depthWrite: false});
  const heatA = [];
  for (const [x, y, ang, len] of [[-4.6, -1.6, 0, 2.0], [4.6, -1.0, Math.PI, 2.0], [-4.6, -0.2, 0, 2.0], [4.6, -2.4, Math.PI, 2.0], [-0.8, 1.8, -Math.PI / 2, 1.4], [0.8, 1.8, -Math.PI / 2, 1.4]]) {
    const m = new THREE.Mesh(arrowGeo(len, 0.42), hotM); m.position.set(x, y, 0); m.rotation.z = ang; m.renderOrder = 11; cutG.add(m); heatA.push({m, len}); }
  const lensTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#c99556'; g.fillRect(0, 0, w, h); const r = rnd(9);
    for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const cx = 30 + i * 56 + (j % 2) * 28 + (r() - 0.5) * 10, cy = 30 + j * 56 + (r() - 0.5) * 10;
      g.fillStyle = '#eef6fb'; g.beginPath(); g.ellipse(cx, cy, 20 + r() * 6, 16 + r() * 6, r() * 3, 0, 7); g.fill(); g.strokeStyle = '#8a5a2e'; g.lineWidth = 5; g.stroke(); }
    g.font = 'bold 44px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#2f6fc4'; g.fillText('воздух', w / 2, h - 28); }).t;
  const lensG = new THREE.Group(); lensG.position.set(-1.0, 0.75, 0.25); scene.add(lensG);
  const lensF = new THREE.Mesh(new THREE.CircleGeometry(0.62, 40), new THREE.MeshBasicMaterial({map: lensTex})); lensF.renderOrder = 12; lensG.add(lensF);
  const lensR = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.7, 40), new THREE.MeshBasicMaterial({color: '#3a3f4c'})); lensR.position.z = 0.01; lensR.renderOrder = 13; lensG.add(lensR);
  const lensL = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 0.55), new THREE.MeshBasicMaterial({color: '#3a3f4c'})); lensL.position.set(0.05, -0.85, -0.01); lensL.rotation.z = 0.25; lensG.add(lensL);
  const dropM = new THREE.MeshStandardMaterial({color: '#4f9fe8', roughness: 0.3, emissive: new THREE.Color('#2f6fc4'), emissiveIntensity: 0.3});
  const drops = []; for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), dropM); m.scale.set(1, 1.35, 1); m.renderOrder = 10; scene.add(m); drops.push(m); }
  const skinM = new THREE.MeshBasicMaterial({color: '#6fc0f2', transparent: true, opacity: 0, depthWrite: false});
  { const s = new THREE.Shape(), x0 = IX0 - 0.03, x1 = -IX0 + 0.03, y0 = IY0 - 0.03, y1 = IY0 + IL * BP + 0.03, d = 0.11;
    s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.closePath(); const hpath = new THREE.Path(); hpath.moveTo(x0 + d, y0 + d); hpath.lineTo(x0 + d, y1 - d); hpath.lineTo(x1 - d, y1 - d); hpath.lineTo(x1 - d, y0 + d); hpath.closePath(); s.holes.push(hpath);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), skinM); m.position.z = 0.03; m.renderOrder = 9; scene.add(m); }

  // ── пруд: дно, вода/лёд, распил, проруби; сани с блоками
  const pondM = new THREE.MeshStandardMaterial({color: '#4f9bd8', roughness: 0.25, transparent: true, opacity: 0.88, depthWrite: false, side: DS});
  { const g = new THREE.CircleGeometry(1, 48); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, pondM); m.scale.set(PRX * 1.12, 1, PRZ * 1.12); m.position.set(PX, -0.35, PZ); m.renderOrder = 4; scene.add(m); }
  const pondC = {w: new THREE.Color('#4f9bd8'), i: new THREE.Color('#b9dcef')};
  const cutLines = []; for (let i = 0; i < 7; i++) { cutLines.push(box(0.05, 0.04, 4.2, 'cutL', PX - 4 + i * 0.6, -0.3, PZ + 1.2, {cast: false, r: 0.01})); }
  for (let j = 0; j < 8; j++) cutLines.push(box(3.6, 0.04, 0.05, 'cutL', PX - 2.2, -0.3, PZ - 0.9 + j * 0.6, {cast: false, r: 0.01}));
  const holes = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) holes.push(box(0.55, 0.03, 0.55, 'pondW', PX - 3.7 + i * 0.6 + 0.3, -0.31, PZ + 2.4 + j * 0.6 + 0.3, {cast: false, r: 0.01, mat: {smooth: true}}));
  const sled = new THREE.Group(); sled.position.set(8.5, 0.08, -9); sled.rotation.y = 0.5; scene.add(sled);
  for (const s of [-1, 1]) { K.tube([[-1.4, 0.06, s * 0.55], [1.2, 0.06, s * 0.55], [1.6, 0.25, s * 0.55], [1.55, 0.5, s * 0.55]], 0.05, 'runner', {parent: sled, n: 16, rs: 6}); for (const x of [-1, 0, 1]) box(0.08, 0.3, 0.08, 'runner', x, 0.2, s * 0.55, {parent: sled, r: 0.01}); }
  box(2.8, 0.07, 1.3, 'plank', 0, 0.38, 0, {parent: sled, r: 0.02});
  const sledB = []; for (let l = 0; l < 2; l++) for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) sledB.push(add(bGeo, 'iceB', -1.0 + i * 0.6 + l * 0.15, 0.68 + l * 0.54, -0.3 + k * 0.6, {parent: sled, mat: {smooth: false, rough: 0.35}}));
  K.tube([[1.5, 0.5, -0.5], [2.4, 0.55, -0.1], [3.0, 0.5, 0.4]], 0.03, 'rope', {parent: sled, n: 10, rs: 5});

  // ── двор: дом, забор, деревья, ели, облака
  { const g = new THREE.Group(); g.position.set(-13, 0, -18); g.rotation.y = 0.45; scene.add(g); house(K, 0, -3, 3, {parent: g, wall: 'log', snow: true}); }
  const hsmoke = smoke(-13 + 0.9, 6.2, -18 - 1.0, 6, 1.2);
  fence(K, S, -24, -6, -11, false); fence(K, S, 14, 30, -12, false);
  const crowns = [];
  for (const [x, z, h, s] of [[-7, -7, 5.5, 31], [12, -15, 6.5, 32], [-20, -30, 7, 33], [20, -34, 6, 34], [-5, -40, 7.5, 35], [26, -22, 6.5, 36]]) {
    const {crown} = tree(x, S(x, z), z, h, 2.4, s, {bare: true}); const L = new THREE.Group(); crown.add(L); crowns.push(L);
    const r = rnd(s); for (let i = 0; i < 6; i++) add(blob(1.3 + r() * 0.6, s * 10 + i, 0.18, 1.6), i % 2 ? 'leaf' : 'leaf2', (r() - 0.5) * 3, 1.2 + r() * 2.2, (r() - 0.5) * 3, {parent: L}); }
  { const r = rnd(9); for (let i = 0, n = 0; i < 300 && n < 26; i++) { const x = lerp(-55, 55, r()), z = lerp(-66, -36, r()); if (Math.abs(x - PX) < 16 && z > -36) continue; fir(x, S(x, z) - 0.05, z, 1.8 + r() * 1.4, true); n++; } }
  const clouds = [cloud(sky, -24, 30, -90, 4, 51), cloud(sky, 16, 34, -100, 5, 52), cloud(sky, 40, 28, -80, 3.6, 53)];
  // снег на крышах, ёлках, заборе — общий материал 'snow' (kit): прячем летом
  const snowMs = []; const snowMat = M('snow', {}), iceMat = M('ice', {}); scene.traverse((o) => { if (o.isMesh && (o.material === snowMat || o.material === iceMat)) { o.userData.s0 = o.scale.clone(); snowMs.push(o); } });
  roofSnow.push(ventSnow); roofSnow.forEach((o) => (o.userData.s0 = o.scale.clone()));

  const animate = (q) => {
    const t = q.t ?? 0, wn = sm(q.winter ?? 0);
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    hsmoke(t, 0.4 + 0.6 * wn);
    grassM.color.copy(grassC).lerp(snowC, wn); hillMs.forEach(({m, c}) => m.color.copy(c).lerp(snowC, wn * 0.8));
    crowns.forEach((L) => { const s = Math.max(0.001, 1 - wn); L.scale.setScalar(s); L.visible = s > 0.01; });
    for (const o of [...snowMs, ...roofSnow]) { const s = sm(wn * 1.3 - 0.15); o.visible = s > 0.02; o.scale.set(o.userData.s0.x, o.userData.s0.y * Math.max(0.01, s), o.userData.s0.z); }
    pondM.color.copy(pondC.w).lerp(pondC.i, wn); pondM.opacity = lerp(0.88, 1, wn);
    const pc = cl(q.pcut ?? 0); cutLines.forEach((m, i) => { const v = sm(pc * 2.2 - (i / cutLines.length) * 1.2) * (wn > 0.5 ? 1 : 0); m.visible = v > 0.02; m.scale.set(i < 7 ? 1 : Math.max(0.01, v), 1, i < 7 ? Math.max(0.01, v) : 1); });
    const tk = cl(q.take ?? 0); holes.forEach((m, i) => { m.visible = wn > 0.5 && tk * holes.length > i; });
    const ld = cl(q.load ?? 0); sledB.forEach((m, i) => { m.visible = ld * sledB.length > i + 0.02; });
    sled.visible = wn > 0.3;
    // лёд в яме: слои падают сверху
    const fl = q.fill ?? IL; blocks.forEach(({m, l, y0}) => { const f = cl(fl - l); m.visible = f > 0.02; m.position.y = y0 + (1 - sm(f)) * 2.6; });
    const gp = sm(q.gap ?? 1), gh = Math.min(IL, Math.max(0, fl)) * BP * gp - 0.08; gapBox.visible = gh > 0.05; gapBox.scale.y = Math.max(0.01, gh); gapBox.position.y = IY0 + 0.04 + gh / 2;
    // опилки: сначала бока снизу вверх, затем верх
    const sw = cl(q.saw ?? 1), s1 = sm(sw / 0.5), s2 = sm((sw - 0.4) / 0.6);
    sideSaw.forEach((m) => { const h = (SAW0 - IY0) * s1; m.visible = h > 0.03; m.scale.y = Math.max(0.01, h); m.position.y = IY0 + h / 2; });
    { const h = (SAW1 - SAW0) * s2; topSaw.visible = h > 0.02; topSaw.scale.y = Math.max(0.01, h); topSaw.position.y = SAW0 + h / 2; sawCrumbs.visible = s2 > 0.3; sawCrumbs.position.y = SAW0 + h - 0.02; sawCrumbs.scale.setScalar(1); }
    const fd = sm(q.floor ?? 1); floorG.visible = fd > 0.02; floorG.position.y = SAW1 + 0.08 + (1 - fd) * 0.0; food.forEach((m) => { m.scale.setScalar(Math.max(0.01, fd)); });
    // градусники
    const th = sm(q.therm ?? 0); tOut.g.visible = tIn.g.visible = th > 0.02; tOut.g.scale.setScalar(Math.max(0.01, th)); tIn.g.scale.setScalar(Math.max(0.01, th));
    tOut.draw(q.tOut ?? 30); tIn.draw(q.tIn ?? 2);
    // жара: стрелки растут к опилкам и бледнеют, упёршись
    const ht = cl(q.heat ?? 0); hotM.opacity = 0.92 * (1 - 0.45 * sm((ht - 0.7) / 0.3));
    heatA.forEach(({m}, i) => { const v = sm(ht * 1.6 - (i % 3) * 0.15); m.visible = v > 0.02; m.scale.set(Math.max(0.01, v), 1, 1); });
    const ln = sm(q.lens ?? 0); lensG.visible = ln > 0.02; lensG.scale.setScalar(Math.max(0.01, ln));
    const mt = cl(q.melt ?? 0);
    drops.forEach((m, i) => { const u = ((t * 0.22 + i / drops.length) % 1 + 1) % 1, x0 = IX0 + 0.2 + hash3(i, 2, 7) * (-2 * IX0 - 0.4);
      let x, y; if (u < 0.6) { x = x0; y = lerp(IY0 + IL * BP - 0.1, BOT + 0.32, u / 0.6); } else if (u < 0.8) { const k = (u - 0.6) / 0.2; x = lerp(x0, 0.15, k); y = BOT + 0.2; } else { x = 0.15; y = lerp(BOT, BOT - 1.1, (u - 0.8) / 0.2); }
      m.position.set(x, y, 0.08); m.visible = mt > 0.05; m.scale.set(Math.max(0.01, mt), Math.max(0.01, mt * 1.35), Math.max(0.01, mt)); });
    skinM.opacity = 0.75 * sm(q.skin ?? 0);
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
