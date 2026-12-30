// @ts-nocheck
// Мир «Новый год опоздал» (30.12, «Сплав 2»): Лондон, 31.12.1962, метель. 1 ед. = 1 м, центр башни x = z = 0, y = 0 — центр циферблата (передний смотрит на +z), земля y = −55.
// Места (q.set): 0 — башня и город; open 1 — снята правая стена (x > 4,6): внутри механизм, маятник (x 1,9), над ним колокол. 1 — комната с простыми настенными часами.
// q: mm — минуты после 23:00 на башенных часах; jit — дрожь застрявшей стрелки; sn 0..1 снег на стрелке, sl 0..1 снег слетает; run 0..1 шестерни крутятся; cold 0..1 синие бусины «помеха» от стрелки к шестерням;
//  ag 0..1 рычаги светятся; coin 0..1 монета падает; hit — удары молота (целая часть = число ударов); city 0..1 окна города; die 0..1 простые часы встают; lump 0..1 снежок лёг на простые стрелки
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeKit, rnd, sm, lerp} from '../kit';
import {makeHero, pbr} from '../hero';

export const LOOK = 2, NEAR = 0.8, FAR = 1400, FOG = [50, 430], SHADOW = 24, SUNAT = [0, 0, 0], SKYR = 1200, SKYFOLLOW = 1;
const CX = 4.6, PXX = 1.9, PZ = 0.95, PV = 1.55; // плоскость среза; маятник: x, z, высота подвеса
export const T = {snow2: [-2.3, 1.1, 6.8], hand: [-1.9, 1.7, 6.7], snow: [-1.6, 2.3, 6.8], pend: [1.95, -3.9, 0.95], lever: [2.0, -0.5, 1.12], wheel: [2.05, 0.35, 0.6], train: [0.9, 0.5, -1.4], shaft: [0.1, 0.1, 3.4], coins: [2.2, -1.9, 1.0], hammer: [0.2, 9.0, -2.4], bell: [1.4, 9.4, 0.4], sgear: [0.55, -0.5, 0.5]};
export const CAMS = {
  h0: {pos: [4.6, -4.2, 27], look: [0, 0.6, 6], fov: 40}, h1: {pos: [6.6, -6.2, 33], look: [0, 1.6, 6], fov: 40}, z0: {pos: [5.2, -2.2, 25], look: [0, 0.9, 6], fov: 40}, z1: {pos: [4.6, -2.6, 23.8], look: [0, 0.7, 6], fov: 40},
  h2: {pos: [16, -3, 58], look: [0, 2.4, 0], fov: 40},
  c0: {pos: [-5.4, 0.2, 18.5], look: [-1.0, 0.9, 6.4], fov: 40}, c1: {pos: [-4.4, 0.4, 16.2], look: [-1.1, 1.1, 6.5], fov: 40}, c2: {pos: [-2.6, -1.0, 21], look: [-0.4, 0.4, 6.4], fov: 40},
  s0: {pos: [36, 5, 17], look: [0.2, 1.6, 0.6], fov: 40}, s1: {pos: [27, 1.5, 11], look: [0.8, -1.2, 1.4], fov: 40}, s2: {pos: [21, 0.6, 9], look: [1.2, -1.6, 1.0], fov: 40},
  e0: {pos: [8.6, 0.9, 3.2], look: [1.9, 0.1, 0.95], fov: 40}, e1: {pos: [7.4, 0.5, 2.4], look: [1.9, 0.0, 0.95], fov: 40}, e2: {pos: [12.5, 0.8, 6.0], look: [1.2, -0.2, 1.8], fov: 40},
  k0: {pos: [6.4, -0.6, 2.6], look: [1.95, -2.0, 0.95], fov: 40}, k1: {pos: [5.9, -0.7, 2.3], look: [1.98, -2.1, 0.92], fov: 40}, k2: {pos: [16, -0.6, 7.5], look: [1.4, -1.9, 0.9], fov: 40},
  b0: {pos: [33, 6.4, 15], look: [0.4, 4.6, 0.9], fov: 40}, b1: {pos: [21, 10.4, 9.5], look: [0.2, 9.0, 0.2], fov: 40},
  r0: {pos: [3.4, 0.6, 15], look: [0, -0.2, 0], fov: 40}, r1: {pos: [2.4, 0.2, 13], look: [0, -0.4, 0], fov: 40},
  w0: {pos: [12, 2, 46], look: [0, 3.4, 0], fov: 40}, w1: {pos: [30, 14, 88], look: [0, -6, 0], fov: 40}, w2: {pos: [36, 18, 98], look: [0, -8, 0], fov: 40},
  c3: {pos: [-3.2, -0.6, 17.6], look: [-0.7, 1.2, 6.4], fov: 40}, o0: {pos: [30, 0.5, 27], look: [0, 1.8, 0.8], fov: 40},
  b2: {pos: [18.5, 10.2, 8.2], look: [0.2, 9.2, -0.3], fov: 40}, r2: {pos: [2.6, 0.3, 14], look: [0, -0.2, 0], fov: 40},
  e3: {pos: [7.0, 0.1, 3.0], look: [1.9, -0.25, 0.95], fov: 40},
  b0b: {pos: [30, 7.2, 13.6], look: [0.4, 5.6, 0.6], fov: 40}, w3: {pos: [37, 18.6, 100], look: [0, -8, 0], fov: 40},
  cover: {pos: [5, -4.4, 30], look: [0, -0.6, 6], fov: 40},
};
const hs = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const A7 = 7 * Math.PI / 180, HI = 5 / 7, LO = 2.2 / 7, W4 = Math.PI / 2; // размах маятника; рычаг ждёт на HI, опускается до LO; период 4 с (как в жизни)

export function build(scene, sky) {
  const K = makeKit(scene, {}), {blob} = K, H = makeHero(scene), {M} = H;
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const bake = (root) => { root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), by = new Map(), del = [];
    root.traverse((e) => { if (!e.isMesh || e.isInstancedMesh || e.material.transparent) return; const key = e.material.uuid + e.castShadow; if (!by.has(key)) by.set(key, {m: e.material, c: e.castShadow, L: []}); let g = e.geometry.index ? e.geometry.toNonIndexed() : e.geometry.clone(); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); g.applyMatrix4(inv.clone().multiply(e.matrixWorld)); by.get(key).L.push(g); del.push(e); });
    del.forEach((e) => e.parent.remove(e)); for (const {m, c, L} of by.values()) { const e = new THREE.Mesh(mergeGeometries(L), m); e.castShadow = c; e.receiveShadow = true; root.add(e); } return root; };
  const canvasTex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t; };
  const stone = pbr('#c9b48c', 0, 0.85, {bump: 'conc', bk: 0.5}), stoneD = pbr('#a08c68', 0, 0.9), gold = pbr('#e0a93a', 0.85, 0.3, {emissive: '#7a4c08', emissiveIntensity: 0.35}), navy = pbr('#1f2c44', 0.3, 0.5), roofM = pbr('#39434c', 0.45, 0.5), snow = new THREE.MeshStandardMaterial({color: '#eef4fc', roughness: 0.95, flatShading: true, emissive: '#b8cdea', emissiveIntensity: 0.16}), handM = pbr('#17202e', 0.45, 0.4);

  // ════ ЦИФЕРБЛАТ: рисунок один раз — стекло, чугунная решётка, римские цифры
  const face = (mir) => canvasTex(1024, 1024, (g) => { g.translate(512, 512); if (mir) g.scale(-1, 1); const R = 508, INK = '#2b2520'; g.fillStyle = '#fff0cc'; g.beginPath(); g.arc(0, 0, 512, 0, 7); g.fill();
    const c = (r, w) => { g.lineWidth = w; g.strokeStyle = INK; g.beginPath(); g.arc(0, 0, r * R, 0, 7); g.stroke(); }; c(0.985, 14); c(0.9, 6); c(0.66, 9); c(0.6, 4); c(0.3, 5); c(0.13, 6);
    for (let i = 0; i < 60; i++) { g.save(); g.rotate(i * Math.PI / 30); g.fillStyle = INK; if (i % 5) g.fillRect(-4, -0.97 * R, 8, 0.06 * R); else { g.beginPath(); g.moveTo(-15, -0.98 * R); g.lineTo(15, -0.98 * R); g.lineTo(0, -0.9 * R); g.fill(); } g.restore(); }
    for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * Math.PI / 6); g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -0.13 * R); g.lineTo(0, -0.6 * R); g.stroke(); g.beginPath(); g.ellipse(0, -0.45 * R, 0.085 * R, 0.14 * R, 0, 0, 7); g.stroke(); g.rotate(Math.PI / 12); g.beginPath(); g.moveTo(0, -0.66 * R); g.lineTo(0, -0.9 * R); g.lineWidth = 3; g.stroke(); g.restore(); }
    ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((s, i) => { g.save(); g.rotate(i * Math.PI / 6); g.translate(0, -0.78 * R); g.font = 'bold 122px serif'; const w = g.measureText(s).width; g.scale(Math.min(0.92, 150 / w), 1); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 4); g.restore(); }); });
  const f1 = face(false), f2 = face(true), glassM = new THREE.MeshStandardMaterial({map: f1, emissive: '#ffcf80', emissiveMap: f1, emissiveIntensity: 0.5, roughness: 0.4}), glassI = new THREE.MeshStandardMaterial({map: f2, emissive: '#ffc873', emissiveMap: f2, emissiveIntensity: 0.4, roughness: 0.5});

  const EXT = H.grp(), RT = H.grp(EXT), CUTS = H.grp(EXT); // RT — правая часть, уезжает при разрезе
  // плита, разделённая плоскостью среза
  const slab = (y, h, hw, m, sn = 0) => { const w = hw + CX; H.bbox(w, h, hw * 2, m, core, (CX - hw) / 2, y, 0, {b: 0.06}); H.bbox(hw - CX - 0.01, h, hw * 2, m, RT, (CX + hw) / 2 + 0.005, y, 0, {b: 0.06}); H.add(B(0.05, h * 0.96, hw * 2 - 0.1), 'cut', CUTS, CX + 0.03, y, 0, {cast: false});
    if (sn) for (const [p, x0, x1] of [[core, -hw, CX], [RT, CX, hw]]) for (const s of [-1, 1]) for (let x = x0 + 0.45; x < x1 - 0.2; x += 0.8) { const e = H.add(blob(0.5, x * 3 + s + y, 0.2, 1.4, 1.1, 0.42 * sn, 0.8, 1), snow, p, x, y + h / 2 + 0.05, s * (hw - 0.45), {cast: false}); } };
  const core = H.grp(EXT);

  // ════ БАШНЯ
  { const g = core; H.add(B(12.2, 48, 12.2), stone, g, 0, -30.65, 0); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const u = -5.6 + i * 1.4; H.add(B(0.42, 47.6, 0.5), stone, g, u, -30.6, s * 6.2); H.add(B(0.5, 47.6, 0.42), stone, g, s * 6.2, -30.6, u); }
    for (let k = 0; k < 6; k++) { H.add(B(13.2, 0.5, 13.2), stoneD, g, 0, -10.6 - k * 8, 0); for (let i = 0; i < 8; i++) { const u = -4.9 + i * 1.4, lit = hs(i, k) > 0.78; for (const [x, z, r] of [[u, 6.13, 0], [6.13, u, 1]]) { const e = H.add(B(0.5, 4.6, 0.06), lit ? K.M('glass', {emissive: 1, win: 1, ei: 0.28}) : navy, g, x, -14.6 - k * 8, z, {cast: false}); if (r) e.rotation.y = Math.PI / 2; } } }
    // угловые столбы часового яруса и звонницы
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = sx > 0 ? RT : g; H.bbox(1.55, 11.6, 1.55, stone, p, sx * 5.42, -0.4, sz * 5.42, {b: 0.08}); H.bbox(1.45, 6.6, 1.45, stone, p, sx * 5.45, 9.4, sz * 5.45, {b: 0.08}); for (const y of [-3.6, 0, 3.6]) H.bbox(0.7, 2.6, 0.12, stoneD, p, sx * 5.42, y, sz * 6.22, {b: 0.04}); for (const y of [-3.6, 0, 3.6]) H.bbox(0.12, 2.6, 0.7, stoneD, p, sx * 6.22, y, sz * 5.42, {b: 0.04});
      H.bbox(1.0, 2.2, 1.0, stone, p, sx * 6.0, 14.4, sz * 6.0, {b: 0.06}); const e = H.add(new THREE.ConeGeometry(0.75, 2.6, 4), roofM, p, sx * 6.0, 16.8, sz * 6.0); e.rotation.y = Math.PI / 4; H.add(new THREE.SphereGeometry(0.2, 12, 8), gold, p, sx * 6.0, 18.15, sz * 6.0); } }
  const DG = [];
  for (let k = 0; k < 4; k++) { const g = H.grp(k === 1 ? RT : core); g.rotation.y = k * Math.PI / 2;
    H.add(B(9.24, 11.6, 1), stone, g, 0, -0.4, 5.5); H.add(B(7.9, 7.9, 0.1), navy, g, 0, 0, 6.03, {cast: false});
    for (const s of [-1, 1]) { H.bbox(8.7, 0.42, 0.4, gold, g, 0, s * 4.12, 6.12); H.bbox(0.42, 8.66, 0.4, gold, g, s * 4.12, 0, 6.12); for (const s2 of [-1, 1]) { H.ring(0.42, 0.07, gold, g, s * 3.3, s2 * 3.3, 6.12, 'z', {seg: 24}); H.rod(0.2, 0.1, gold, g, s * 3.3, s2 * 3.3, 6.12, 'z'); } }
    H.add(new THREE.CircleGeometry(3.52, 72), glassM, g, 0, 0, 6.14, {cast: false}); H.ring(3.6, 0.13, gold, g, 0, 0, 6.18, 'z', {seg: 96});
    for (let i = 0; i < 9; i++) { H.bbox(0.72, 0.9, 0.12, i % 2 ? navy : gold, g, -4 + i, -5.35, 6.06, {b: 0.03}); H.bbox(0.6, 0.55, 0.12, i % 2 ? gold : navy, g, -4 + i, 4.86, 6.06, {b: 0.03}); }
    const e = H.add(new THREE.CircleGeometry(3.3, 64), glassI, g, 0, 0, 4.96, {cast: false}); e.rotation.y = Math.PI; H.ring(3.38, 0.12, 'iron', g, 0, 0, 4.94, 'z', {seg: 72});
    for (let i = 0; i < 9; i++) { const x = -4 + i, e2 = H.add(blob(0.5, i + k * 9, 0.2, 1.4, 1.15, 0.5, 0.55, 1), snow, g, x, 4.42, 6.3, {cast: false}); if (Math.abs(i - 4) < 4.1) H.add(blob(0.42, i + 40 + k * 9, 0.2, 1.4, 1.25, 0.55, 0.5, 1), snow, g, x * 0.9, -3.86, 6.42, {cast: false}); }
    // звонница: три стрельчатые арки
    const s = new THREE.Shape([[-4.7, 0], [4.7, 0], [4.7, 6.5], [-4.7, 6.5]].map((v) => new THREE.Vector2(...v))); for (const x of [-2.95, 0, 2.95]) { const h = new THREE.Path(); h.moveTo(x - 1.15, 0.7); h.lineTo(x + 1.15, 0.7); h.lineTo(x + 1.15, 4.0); h.quadraticCurveTo(x + 1.05, 5.2, x, 5.8); h.quadraticCurveTo(x - 1.05, 5.2, x - 1.15, 4.0); h.closePath(); s.holes.push(h); }
    H.plate(s, 0.7, stone, g, 0, 6.1, 5.2, {b: 0.05}); for (const x of [-2.95, 0, 2.95]) H.bbox(2.3, 0.14, 0.2, gold, g, x, 6.86, 6.0, {b: 0.03});
    if (k !== 1) DG.push(g); }
  slab(-6.45, 0.7, 6.75, stoneD, 1); slab(5.75, 0.7, 6.85, stoneD, 1); slab(12.95, 0.75, 6.95, stoneD, 1);
  for (const s of [-1, 1]) { H.add(B(0.05, 11.5, 0.98), 'cut', CUTS, CX + 0.04, -0.4, s * 5.5, {cast: false}); H.add(B(0.05, 5.9, 0.7), 'cut', CUTS, CX + 0.12, 9.3, s * 5.55, {cast: false}); }
  // крыша, фонарь, шпиль
  { const g = core, pyr = (r0, r1, h, m, y, o = {}) => { const e = H.add(new THREE.CylinderGeometry(r1 * 1.4142, r0 * 1.4142, h, 4, 1), m, g, 0, y + h / 2, 0, o); e.rotation.y = Math.PI / 4; return e; };
    const rf = roofM.clone(); rf.flatShading = true; pyr(5.9, 2.7, 8.6, rf, 13.3); for (let k = 0; k < 3; k++) for (let i = 0; i < 5 - k; i++) for (let s = 0; s < 4; s++) { const a = s * Math.PI / 2, u = (i - (4 - k) / 2) * 1.7, y = 14.9 + k * 2.3, d = 5.9 - 3.2 * ((y - 13.3) / 8.6) + 0.12, gg = H.grp(g); gg.rotation.y = a; H.bbox(0.62, 0.95, 0.4, gold, gg, u, y, d, {b: 0.04}); H.add(blob(0.36, i + k * 5, 0.2, 1.4, 1.1, 0.4, 0.8, 1), snow, gg, u, y + 0.56, d + 0.05, {cast: false}); }
    H.bbox(6.0, 0.5, 6.0, gold, g, 0, 22.1, 0); H.add(B(4.4, 3.4, 4.4), K.M('glass', {emissive: 1, win: 1, ei: 0.45}), g, 0, 24, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) H.bbox(0.6, 3.6, 0.6, stone, g, a * 2.3, 24, b * 2.3); for (let i = -1; i <= 1; i++) for (const s of [-1, 1]) { H.bbox(0.22, 3.4, 0.22, stone, g, i * 1.1, 24, s * 2.3); H.bbox(0.22, 3.4, 0.22, stone, g, s * 2.3, 24, i * 1.1); }
    H.bbox(6.0, 0.5, 6.0, stoneD, g, 0, 26, 0); pyr(2.8, 0.12, 13, rf, 26.2); H.rod(0.09, 3.4, gold, g, 0, 40.6, 0); H.add(new THREE.SphereGeometry(0.42, 16, 12), gold, g, 0, 39.6, 0); H.bbox(1.3, 0.14, 0.14, gold, g, 0, 41.6, 0); }

  // ════ СТРЕЛКИ переднего циферблата и снег на них
  const mkMin = (p) => { H.plate([[-0.17, -1.05], [0.17, -1.05], [0.2, 0], [0.13, 2.5], [0.2, 2.62], [0, 3.3], [-0.2, 2.62], [-0.13, 2.5], [-0.2, 0]], 0.1, handM, p, 0, 0, 0, {b: 0.03}); H.rod(0.36, 0.14, handM, p, 0, -1.05, 0.05, 'z'); H.rod(0.27, 0.3, gold, p, 0, 0, 0.1, 'z'); };
  const mkHour = (p) => H.plate([[-0.2, -0.75], [0.2, -0.75], [0.26, 0], [0.2, 1.35], [0.36, 1.6], [0, 2.25], [-0.36, 1.6], [-0.2, 1.35], [-0.26, 0]], 0.1, handM, p, 0, 0, 0, {b: 0.03});
  const mH = H.grp(EXT, 0, 0, 6.62), hH = H.grp(EXT, 0, 0, 6.38); mkMin(mH); mkHour(hH); bake(mH); bake(hH);
  const SN = []; for (let i = 0; i < 17; i++) { const y = 0.45 + i * 0.165, r = 0.13 + 0.12 * hs(i, 4) + (i > 8 ? 0.03 : 0); const e = H.add(blob(r, i * 3.1, 0.22, 1.4, 1.0, 1.25, 0.95, 1), snow, mH, 0.16 + r * 0.55, y, 0.08); e.rotation.z = hs(i, 6) * 3; SN.push({e, x: e.position.x, y, d: hs(i, 8) * 0.45}); }
  for (let i = 0; i < 4; i++) H.add(blob(0.2 - i * 0.02, i + 70, 0.2, 1.4, 1.1, 0.8, 1, 1), snow, hH, -0.12 + i * 0.09, 2.06 + 0.1 * (1.5 - Math.abs(i - 1.5)), 0.06);

  // ════ МЕХАНИЗМ: чугунная станина, шестерни по линии от стрелок к маятнику
  const ME = H.grp(EXT); { const g = H.grp(ME), grn = M.green; for (const z of [-2.9, 2.6]) { H.bbox(2.6, 4.7, 0.9, pbr('#a8553f', 0, 0.85, {bump: 'conc', bk: 0.6}), g, -0.2, -3.85, z); H.bbox(2.9, 0.22, 1.2, stone, g, -0.2, -1.62, z); }
    for (const x of [-1.0, 0.95]) { H.bbox(0.22, 0.42, 7.0, grn, g, x, -1.28, -0.1); for (const z of [-1.75, 0.0, PZ]) { H.plate([[-0.34, 0], [0.34, 0], [0.13, 1.35], [-0.13, 1.35]], 0.12, grn, g, x + 0.06, -1.1, z, {rot: [0, -Math.PI / 2, 0], b: 0.025}); H.rod(0.15, 0.2, 'brass', g, x, 0, z, 'x'); } } for (const z of [-3.4, 0.45, 3.2]) H.bbox(2.0, 0.34, 0.2, grn, g, 0, -1.28, z);
    H.bbox(0.3, 0.26, 7.0, M.green, g, PXX, PV + 0.28, -1.5); H.bbox(0.22, 0.3, 0.3, M.brass, g, PXX, PV + 0.06, PZ); H.bbox(0.3, 8.0, 0.34, M.green, g, PXX - 0.02, -2.2, -4.6);
    H.rod(0.07, 5.9, 'steel', g, 0, 0, 3.2, 'z'); for (const z of [1.6, 3.4]) { H.bbox(0.16, 1.2, 0.16, 'iron', g, 0, -0.62, z); H.ring(0.14, 0.05, 'brass', g, 0, 0, z, 'z', {seg: 24}); } H.bbox(0.3, 0.2, 1.2, 'iron', g, 0, -1.2, 3.9); H.bbox(0.16, 5, 0.16, 'iron', g, 0, -3.7, 4.4);
    // лестница, ящик, масло, верёвка — чтобы низ комнаты жил
    for (let i = 0; i < 9; i++) H.rod(0.05, 1.1, 'woodDark', g, -3.4 + i * 0.12, -5.9 + i * 0.62, -3.9, 'x'); for (const s of [-0.55, 0.55]) { const e = H.rod(0.06, 5.6, 'woodDark', g, -2.9 + s, -3.4, -3.9); e.rotation.z = -0.19; } H.bbox(1.5, 0.9, 1.0, 'wood', g, 3.3, -5.62, 3.6); H.bbox(1.2, 0.12, 0.8, 'woodDark', g, 3.3, -5.12, 3.6); H.turned([[0, 0], [0.24, 0], [0.24, 0.32], [0.06, 0.62], [0.04, 0.8]], 'copper', g, 3.1, -5.06, 3.6); H.turned([[0, 0], [0.5, 0], [0.55, 0.9], [0, 0.9]], 'wood', g, 3.6, -6.08, -3.4); for (const y of [0.2, 0.7]) H.ring(0.54, 0.03, 'iron', g, 3.6, -6.08 + y, -3.4); for (let i = 0; i < 4; i++) H.ring(0.42, 0.06, pbr('#c9b285', 0, 0.9), g, 3.5, -6.0 + i * 0.1, 1.2); bake(g); }
  const gear = (r, n, m, p, x, y, z, th = 0.16) => { const G = H.grp(p, x, y, z), d = 0.075, P = []; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, w = 6.2832 / n; for (const [k, q] of [[-0.27, -1], [-0.14, 1], [0.14, 1], [0.27, -1]]) P.push(new THREE.Vector2(Math.cos(a + k * w) * (r + q * d), Math.sin(a + k * w) * (r + q * d))); }
    const s = new THREE.Shape(P); if (r > 0.5) for (let i = 0; i < 5; i++) { const a0 = i * 1.2566 + 0.13, a1 = (i + 1) * 1.2566 - 0.13, h = new THREE.Path(); h.absarc(0, 0, r * 0.78, a0, a1, false); h.absarc(0, 0, r * 0.28, a1 - 0.18, a0 + 0.18, true); h.closePath(); s.holes.push(h); }
    const e = H.plate(s, th, m, G, 0, 0, 0, {b: 0.015}); e.rotation.y = Math.PI / 2; e.position.x = -th / 2; H.rod(0.11, th + 0.2, 'steel', G, 0, 0, 0, 'x'); return G; };
  const Z1 = -1.75, Z2 = 0; const g1 = gear(1.35, 54, 'brass', ME, 0.45, 0, Z1), p2 = gear(0.32, 13, 'steel', ME, 0.45, 0, Z2, 0.24), g2 = gear(0.72, 30, 'brass', ME, 0.7, 0, Z2 + 0.0, 0.14), p3 = gear(0.2, 8, 'steel', ME, 0.7, 0, PZ, 0.2);
  H.rod(0.08, 2.2, 'steel', ME, 0, 0, Z1, 'x'); H.rod(0.07, 2.2, 'steel', ME, 0, 0, Z2, 'x'); H.rod(0.06, 3.0, 'steel', ME, 0.45, 0, PZ, 'x');
  const drum = H.grp(ME, -0.35, 0, Z1); { H.rod(0.62, 1.0, 'copper', drum, 0, 0, 0, 'x'); for (let i = 0; i < 8; i++) H.ring(0.63, 0.045, 'steel', drum, -0.42 + i * 0.12, 0, 0, 'x', {seg: 32, ts: 8}); } H.rod(0.035, 6, 'steel', ME, -0.35, -3.1, Z1 - 0.65);
  const bv = gear(0.36, 16, 'brass', ME, 0, 0, 0.42); bv.rotation.y = Math.PI / 2; // коническая пара к валу стрелок
  const shaftM = H.grp(ME, 0, 0, 2.4); H.rod(0.2, 0.18, 'brass', shaftM, 0, 0, 0, 'z', {seg: 6});

  // спуск: шестилучевое колесо поднимает рычаги штифтами
  const legM = pbr('#aeb8c2', 0.9, 0.25), armM = pbr('#e0962a', 0.25, 0.35, {emissive: '#ff9a1a', emissiveIntensity: 0});
  const ew = H.grp(ME, PXX - 0.2, 0, PZ); for (let i = 0; i < 6; i++) { const e = H.grp(ew); e.rotation.x = i * Math.PI / 3; H.plate([[-0.075, 0], [0.075, 0], [0.045, 0.6], [0.06, 0.74], [-0.045, 0.74]], 0.05, legM, e, i % 2 ? 0.02 : -0.09, 0, 0, {rot: [0, Math.PI / 2, 0], b: 0.012}); } H.rod(0.2, 0.24, 'brass', ew, 0, 0, 0, 'x'); for (let i = 0; i < 3; i++) { const a = i * 2.0944; H.rod(0.035, 0.42, 'chrome', ew, 0.16, Math.cos(a) * 0.14, Math.sin(a) * 0.14, 'x'); }
  const arms = [-1, 1].map((s) => { const g = H.grp(ME, PXX + 0.12, PV, PZ + s * 0.1); H.rod(0.09, 0.2, 'chrome', g, 0, 0, 0, 'x'); H.plate([[-0.05, 0.05], [0.05, 0.05], [s * 0.3 + 0.06, -0.8], [s * 0.3 + 0.06, -1.6], [s * 0.06 + 0.05, -2.35], [s * 0.06 - 0.05, -2.35], [s * 0.3 - 0.06, -1.65], [s * 0.3 - 0.06, -0.8]], 0.08, armM, g, 0.04, 0, 0, {rot: [0, -Math.PI / 2, 0], b: 0.015}); H.bbox(0.14, 0.16, 0.2, 'red', g, -0.04, -0.98, s * 0.26, {b: 0.02}); H.bbox(0.1, 0.09, 0.26, armM, g, 0.0, -1.52, s * 0.18, {b: 0.02}); H.add(new THREE.SphereGeometry(0.075, 24, 16), 'brass', g, 0, -2.33, s * 0.02); return g; });
  // маятник: стержень, груз, полочка с монетами
  const pen = H.grp(ME, PXX + 0.02, PV, PZ); { H.rod(0.055, 5.4, 'steel', pen, 0, -2.7, 0); H.bbox(0.05, 0.3, 0.2, 'chrome', pen, 0, 0.05, 0); H.turned([[0, -6.5], [0.4, -6.5], [0.44, -6.44], [0.44, -5.0], [0.4, -4.94], [0, -4.94]], 'steel', pen); for (const y of [-6.2, -5.24]) H.turned([[0.46, y - 0.07], [0.48, y - 0.05], [0.48, y + 0.05], [0.46, y + 0.07]], 'brass', pen); H.rod(0.09, 0.3, 'chrome', pen, 0, -6.6, 0); H.turned([[0.06, -3.62], [0.2, -3.6], [0.5, -3.5], [0.52, -3.47], [0.52, -3.42], [0.48, -3.41], [0.06, -3.41]], 'brass', pen); }
  const cTex = canvasTex(256, 256, (g) => { g.fillStyle = '#c98a5a'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#7a4522'; g.lineWidth = 6; g.beginPath(); g.arc(128, 128, 116, 0, 7); g.stroke(); g.fillStyle = '#7a4522'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 54px serif'; g.fillText('ONE', 128, 92); g.fillText('PENNY', 128, 150); }), cM = pbr('#b86f42', 0.75, 0.35), cT = new THREE.MeshStandardMaterial({map: cTex, roughness: 0.4, metalness: 0.5});
  const coin = (p, x, y, z, r) => { const g = H.grp(p, x, y, z); H.turned([[0, 0], [0.165, 0], [0.175, 0.008], [0.175, 0.03], [0.165, 0.036], [0.15, 0.032], [0, 0.032]], cM, g, 0, 0, 0, {seg: 40}); const e = H.add(new THREE.CircleGeometry(0.15, 32), cT, g, 0, 0.036, 0, {cast: false}); e.rotation.set(-Math.PI / 2, 0, Math.PI / 2 + r); return g; };
  for (let i = 0; i < 4; i++) coin(pen, 0.29 + 0.012 * Math.sin(i * 2), -3.405 + i * 0.037, 0.012 * Math.cos(i * 3), i * 0.5); for (let i = 0; i < 2; i++) coin(pen, -0.02, -3.405 + i * 0.037, 0.31, i); for (let i = 0; i < 3; i++) coin(pen, -0.02, -3.405 + i * 0.037, -0.31, i); const c5 = coin(pen, 0.29, -3.257, 0, 0.1);
  const cold = H.flow([[0, 0.02, 7.0], [0, 0.02, 4.5], [0, 0.02, 1.2], [0.35, 0.05, 0.3], [0.9, 0.1, 0.15], [0.95, 0.1, 0.6], [1.45, 0.05, 0.9]], 26, 0.12, '#58b8ff', ME, {hot: 1.3});
  const L1 = [[3.2, 3.4, 3.6, 46, 16], [-2.6, 2.6, -1.5, 34, 14], [4.4, -2.6, -2.0, 26, 13], [3.6, 11.6, 3.0, 40, 14]].map(([x, y, z, i, d]) => { const l = new THREE.PointLight('#ffd49a', i, d, 1.6); l.position.set(x, y, z); l.userData.i = i; EXT.add(l); return l; });
  for (const [x, z] of [[-2.2, 2.6], [-2.2, -2.8]]) { H.rod(0.03, 1.6, 'black', ME, x, 4.6, z); H.turned([[0.5, 0], [0.12, 0.3], [0.08, 0.42]], 'green', ME, x, 3.5, z); H.add(new THREE.SphereGeometry(0.17, 16, 12), new THREE.MeshBasicMaterial({color: new THREE.Color(2.4, 1.9, 1.2)}), ME, x, 3.46, z, {cast: false}); }

  // ════ КОЛОКОЛ И МОЛОТ
  const bell = H.grp(EXT, 0, 11.3, 0); { const br = pbr('#9a7436', 0.8, 0.36); H.turned([[0, 0.1], [0.5, 0.06], [0.85, -0.12], [1.02, -0.5], [1.12, -1.3], [1.36, -2.1], [1.72, -2.62], [1.9, -2.85], [1.82, -2.95], [1.6, -2.75], [1.2, -2.1], [0.95, -1.3], [0, -0.4]], br, bell, 0, 0, 0, {seg: 72}); for (const [r, y] of [[1.06, -0.62], [1.09, -0.86], [1.52, -2.3], [1.62, -2.46]]) H.ring(r, 0.035, gold, bell, 0, y, 0); H.bbox(0.5, 0.6, 0.5, 'iron', bell, 0, 0.3, 0); }
  { const g = H.grp(EXT); H.bbox(0.7, 0.55, 9.6, 'green', g, 0, 12.0, 0); for (const z of [-4.2, 4.2]) H.bbox(0.5, 5.4, 0.5, 'green', g, 0, 9.0, z); H.bbox(0.3, 0.3, 1.2, 'iron', g, 0, 10.6, -3.5); H.rod(0.03, 11, 'steel', g, 0.1, 5.2, -3.2); }
  const ham = H.grp(EXT, 0, 10.6, -3.0); { H.rod(0.09, 0.6, 'chrome', ham, 0, 0, 0, 'x'); H.bbox(0.16, 1.7, 0.2, 'iron', ham, 0, -0.8, 0); H.turned([[0, -0.36], [0.26, -0.36], [0.32, -0.28], [0.32, 0.28], [0.26, 0.36], [0, 0.36]], 'cut2', ham, 0, -1.72, 0.1, {rot: [Math.PI / 2, 0, 0], seg: 32}); }
  { const g = H.grp(EXT); for (let i = 0; i < 26; i++) { const e = H.add(blob(0.55 + 0.35 * hs(i, 1), i + 300, 0.2, 1.4, 1.3, 0.34, 1.1, 1), snow, g, i < 13 ? -4.6 + i * 0.68 : -4.7 + hs(i, 3) * 0.9, 6.14, i < 13 ? 4.75 - hs(i, 2) * 0.7 : 4.2 - (i - 13) * 0.68, {cast: false}); } H.bbox(1.5, 0.9, 1.1, 'wood', g, 2.6, 6.56, 1.9); H.bbox(1.6, 0.1, 1.2, 'woodDark', g, 2.6, 7.05, 1.9); for (let i = 0; i < 4; i++) H.ring(0.5, 0.07, pbr('#c9b285', 0, 0.9), g, 2.4, 6.2 + i * 0.12, -0.6); bake(g); } // снег намело в арки, ящик и верёвка
  const waves = [0, 1, 2].map(() => { const e = H.add(new THREE.TorusGeometry(1, 0.006, 8, 96), new THREE.MeshBasicMaterial({color: '#ffd98a', transparent: true, opacity: 0, depthWrite: false}), EXT, 0, 9.6, 0, {cast: false}); e.rotation.x = Math.PI / 2; return e; });

  // прожекторы на камень снизу
  const FLD = [[-9, -19, 21, 1000], [22, -17, 9, 850], [3, 8, 24, 230]].map(([x, y, z, i]) => { const l = new THREE.PointLight('#ffc27a', i, 70, 1.75); l.position.set(x, y, z); l.userData.i = i; EXT.add(l); return l; });

  // ════ ГОРОД ВНИЗУ
  const cityM = []; { const G0 = -55; H.add(new THREE.PlaneGeometry(1600, 1600), pbr('#8fa3bf', 0, 0.95), EXT, 0, G0, -300, {rot: [-Math.PI / 2, 0, 0], cast: false});
    const riv = H.add(new THREE.PlaneGeometry(76, 1500), pbr('#16243a', 0.2, 0.35), EXT, 96, G0 + 0.6, -300, {rot: [-Math.PI / 2, 0, 0], cast: false});
    const wt = canvasTex(256, 256, (g) => { g.fillStyle = '#d6cdbf'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) { g.fillStyle = '#4a4a52'; g.fillRect(x * 42 + 12, y * 51 + 12, 19, 28); } }), we = canvasTex(256, 256, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) if (hs(x + y * 6, 5) > 0.4) { g.fillStyle = hs(x + y * 6, 9) > 0.5 ? '#ffc56a' : '#ffaf4a'; g.fillRect(x * 42 + 12, y * 51 + 12, 19, 28); } });
    const mats = ['#a9806a', '#b7a487', '#8d6e63'].map((c) => { const m = new THREE.MeshStandardMaterial({color: c, map: wt, emissive: '#ffffff', emissiveMap: we, emissiveIntensity: 0.6, roughness: 0.9}); cityM.push(m); return m; });
    const prism = new THREE.BufferGeometry(); { const v = [[-0.54, 0, 0.54], [0.54, 0, 0.54], [0.54, 0, -0.54], [-0.54, 0, -0.54], [-0.54, 1, 0], [0.54, 1, 0]], f = [[0, 1, 5], [0, 5, 4], [2, 3, 4], [2, 4, 5], [1, 2, 5], [3, 0, 4]]; prism.setAttribute('position', new THREE.BufferAttribute(new Float32Array(f.flat().flatMap((i) => v[i])), 3)); prism.computeVertexNormals(); }
    const box = B(1, 1, 1); box.translate(0, 0.5, 0); const L = [[], [], []], D = new THREE.Object3D(); let n = 0;
    for (let ix = -17; ix < 26; ix++) for (let iz = -3; iz < 30; iz++) { const x = ix * 17 + (iz % 2) * 3, z = -iz * 19 + 12; if (x > 48 && x < 142) continue; if (x > -22 && x < 44 && z > -190) continue; if (Math.abs(x + 32) < 7 || Math.abs(z + 121) < 7) continue; n++; const h = 11 + hs(n, 1) * 13; L[Math.floor(hs(n, 2) * 3)].push([x, h, z, 13.5, 14 + hs(n, 3) * 2.5, hs(n, 4) > 0.5 ? 1 : 0]); }
    const all = L.flat(), rf = new THREE.InstancedMesh(prism, new THREE.MeshStandardMaterial({color: '#c3d2e8', roughness: 0.95, flatShading: true}), all.length), ch = new THREE.InstancedMesh(box, pbr('#7d4b3c', 0, 0.9), all.length);
    const put = (im, i, x, y, z, a, b, c, ry) => { D.position.set(x, y, z); D.scale.set(a, b, c); D.rotation.set(0, ry, 0); D.updateMatrix(); im.setMatrixAt(i, D.matrix); };
    L.forEach((l, k) => { const im = new THREE.InstancedMesh(box, mats[k], l.length); l.forEach(([x, h, z, w, d, r], i) => put(im, i, x, G0, z, r ? d : w, h, r ? w : d, r ? Math.PI / 2 : 0)); im.frustumCulled = false; EXT.add(im); }); all.forEach(([x, h, z, w, d, r], i) => { put(rf, i, x, G0 + h, z, r ? d : w, 5, r ? w : d, r ? Math.PI / 2 : 0); put(ch, i, x + 3.4, G0 + h + 1, z + 2.4, 1.6, 5.4, 2.6, 0); }); rf.frustumCulled = ch.frustumCulled = false; EXT.add(rf, ch);
    // дымка у горизонта: город тает, края земли не видно
    { const c = canvasTex(4, 128, (x) => { const q = x.createLinearGradient(0, 128, 0, 0); q.addColorStop(0, 'rgba(56,70,102,1)'); q.addColorStop(0.42, 'rgba(56,70,102,1)'); q.addColorStop(1, 'rgba(56,70,102,0)'); x.fillStyle = q; x.fillRect(0, 0, 4, 128); }); const e = H.add(new THREE.CylinderGeometry(560, 560, 170, 48, 1, true), new THREE.MeshBasicMaterial({map: c, transparent: true, side: 1, fog: false, depthWrite: false}), EXT, 0, G0 + 60, 0, {cast: false, recv: false}); e.renderOrder = -1; }
    // дворец вдоль реки
    const g = H.grp(EXT), pal = new THREE.MeshStandardMaterial({color: '#c4ae86', map: wt.clone(), emissive: '#ffffff', emissiveMap: we.clone(), emissiveIntensity: 0.6, roughness: 0.9}); for (const t of [pal.map, pal.emissiveMap]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 1); t.needsUpdate = true; } cityM.push(pal);
    H.add(B(26, 23, 150), pal, g, 20, G0 + 11.5, -85); for (const x of [14, 27]) { const e = H.add(prism, snow, g, x, G0 + 23, -85); e.scale.set(150, 6.5, 12.6); e.rotation.y = Math.PI / 2; } for (let i = 0; i < 16; i++) for (const x of [7, 33]) { H.add(B(1.8, 29, 1.8), stoneD, g, x, G0 + 14.5, -11 - i * 9.9); H.add(new THREE.ConeGeometry(1.4, 5, 4), roofM, g, x, G0 + 31.5, -11 - i * 9.9); } H.add(B(16, 74, 16), stone, g, 22, G0 + 37, -168); H.add(B(17.5, 1.2, 17.5), snow, g, 22, G0 + 74.5, -168); for (const a of [-1, 1]) for (const b of [-1, 1]) { H.add(B(3.4, 80, 3.4), stoneD, g, 22 + a * 8, G0 + 40, -168 + b * 8); H.add(new THREE.ConeGeometry(2.6, 9, 4), roofM, g, 22 + a * 8, G0 + 84.5, -168 + b * 8); } bake(g);
    // мост: арки и фонари
    const br = H.grp(EXT), s = new THREE.Shape([[52, 0], [140, 0], [140, 11], [52, 11]].map((v) => new THREE.Vector2(...v))); for (let i = 0; i < 6; i++) { const h = new THREE.Path(), x = 60 + i * 14.4; h.absellipse(x, 0.3, 5.9, 7.6, 0, Math.PI, false); h.closePath(); s.holes.push(h); } H.add(new THREE.ExtrudeGeometry(s, {depth: 12, bevelEnabled: false}), pbr('#5d7d68', 0.1, 0.8), br, 0, G0 + 0.8, -46); H.add(B(90, 0.6, 12.6), snow, br, 96, G0 + 12.1, -40, {cast: false});
    const lp = []; for (let i = 0; i < 13; i++) for (const z of [-34.6, -45.4]) lp.push([54 + i * 7, G0 + 16.5, z]); for (let i = 0; i < 46; i++) { lp.push([-32 + (i % 2 ? 4 : -4), G0 + 7, 30 - i * 11]); } for (let i = 0; i < 30; i++) lp.push([-240 + i * 9, G0 + 7, -121 + (i % 2 ? 4 : -4)]); for (let i = 0; i < 34; i++) lp.push([56, G0 + 7, 20 - i * 14]);
    const li = new THREE.InstancedMesh(new THREE.SphereGeometry(0.75, 10, 8), new THREE.MeshBasicMaterial({color: new THREE.Color(2.2, 1.6, 0.85)}), lp.length); lp.forEach(([x, y, z], i) => put(li, i, x, y, z, 1, 1, 1, 0)); li.frustumCulled = false; li.userData.noLine = true; EXT.add(li); bake(br); }

  // ════ МЕТЕЛЬ: мягкие хлопья только перед башней, не у объектива
  const NF = 460, fl = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({color: '#eaf2ff', transparent: true, opacity: 0.85, depthWrite: false}), NF); fl.frustumCulled = false; fl.userData.noLine = true; EXT.add(fl);
  const FD = new THREE.Object3D();

  // ════ КОМНАТА С ПРОСТЫМИ ЧАСАМИ
  const RM = H.grp(); let rp, rg, rm, rh, lumpE; { const g = H.grp(RM), paper = canvasTex(512, 512, (c) => { c.fillStyle = '#45685e'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#4d7267' : '#426359'; c.fillRect(i * 64, 0, 64, 512); } c.fillStyle = '#7fa08c'; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { c.beginPath(); c.arc(x * 64 + 32, y * 64 + 32 + (x % 2) * 32, 5, 0, 7); c.fill(); } }); paper.wrapS = paper.wrapT = THREE.RepeatWrapping; paper.repeat.set(4, 4);
    H.add(new THREE.PlaneGeometry(26, 26), new THREE.MeshStandardMaterial({map: paper, roughness: 0.95}), g, 0, 2, -0.72, {cast: false}); H.add(B(26, 2.6, 0.2), 'woodDark', g, 0, -7.0, -0.62); H.add(B(26, 0.2, 0.36), 'wood', g, 0, -5.65, -0.55);
    // корпус: рама и задняя стенка, перед открыт
    H.bbox(3.7, 9.2, 0.16, 'woodDark', g, 0, -0.1, -0.5); for (const s of [-1, 1]) { H.bbox(0.3, 9.4, 1.5, 'wood', g, s * 1.85, -0.1, 0.12); H.turned([[0.12, 0], [0.2, 0.2], [0.13, 0.4], [0.13, 2.2], [0.2, 2.4], [0.12, 2.6]], 'wood', g, s * 1.85, 1.6, 0.95); } H.bbox(4.3, 0.36, 1.8, 'wood', g, 0, 4.7, 0.14); H.bbox(4.3, 0.36, 1.8, 'wood', g, 0, -4.9, 0.14); H.plate([[-2.0, 0], [2.0, 0], [1.4, 0.55], [0.5, 0.75], [0, 1.4], [-0.5, 0.75], [-1.4, 0.55]], 0.9, 'wood', g, 0, 4.95, -0.4, {b: 0.06}); H.turned([[0.1, 0], [0.22, 0.14], [0.22, 0.3], [0, 0.55]], 'brass', g, 0, 6.3, 0.05);
    const d = H.add(new THREE.CircleGeometry(1.42, 64), new THREE.MeshStandardMaterial({map: f1, roughness: 0.4, emissive: '#fff', emissiveMap: f1, emissiveIntensity: 0.12}), g, 0, 2.9, 0.42, {cast: false}); H.ring(1.47, 0.09, 'brass', g, 0, 2.9, 0.42, 'z'); H.rod(1.46, 0.5, 'brass', g, 0, 2.9, 0.14, 'z');
    H.bbox(3.4, 0.2, 0.4, 'brass', g, 0, 0.98, -0.2); H.bbox(0.3, 2.6, 0.12, 'brass', g, 0, 0.1, -0.36);
    // еловая гирлянда с шарами, полка со свечой, окно с метелью
    for (let i = 0; i < 30; i++) { const u = i / 29 * 2 - 1, x = u * 3.0, y = 5.35 - 0.0 + 1.1 * (1 - u * u) * 0.0 - 0.9 * u * u; const e = H.add(new THREE.ConeGeometry(0.2, 0.75, 6), K.M('leafDark'), g, x, y, 1.0 - 0.25 * u * u); e.rotation.set(hs(i, 1) * 1.6 - 0.8, 0, Math.PI / 2 * (u > 0 ? -1 : 1) + hs(i, 2) - 0.5); if (i % 5 === 2) H.add(new THREE.SphereGeometry(0.2, 24, 16), i % 2 ? 'red' : 'yellow', g, x, y - 0.32, 1.22); }
    H.add(B(3.6, 6.0, 0.1), new THREE.MeshBasicMaterial({color: '#1c2f52'}), g, -4.9, 1.4, -0.6, {cast: false}); for (const x of [-6.7, -4.9, -3.1]) H.bbox(0.24, 6.3, 0.34, 'white', g, x, 1.4, -0.45); for (const y of [-1.65, 1.4, 4.45]) H.bbox(3.9, 0.24, 0.34, 'white', g, -4.9, y, -0.45); H.bbox(4.3, 0.22, 0.9, 'white', g, -4.9, -1.9, -0.2); for (let i = 0; i < 7; i++) H.add(blob(0.4, i, 0.2, 1.4, 1.1, 0.5, 0.5, 1), snow, g, -6.4 + i * 0.5, -1.46, -0.42, {cast: false});
    H.bbox(2.6, 0.18, 1.2, 'wood', g, 4.0, -1.4, 0); H.turned([[0, 0], [0.42, 0], [0.42, 0.06], [0.14, 0.14], [0.14, 0.3], [0, 0.3]], 'brass', g, 3.6, -1.3, 0.1); H.rod(0.12, 1.0, 'white', g, 3.6, -0.5, 0.1); H.bbox(0.5, 1.3, 0.9, 'red', g, 4.5, -0.66, 0); H.bbox(0.34, 1.1, 0.9, 'blue', g, 4.94, -0.76, 0); bake(g);
    H.add(new THREE.SphereGeometry(0.1, 12, 10), new THREE.MeshBasicMaterial({color: new THREE.Color(3, 2.1, 1)}), RM, 3.6, 0.12, 0.1, {cast: false}).scale.y = 2;
    rg = H.grp(RM, 0, -0.45, 0.0); { const e = gear(0.86, 18, 'brass', rg, 0, 0, 0, 0.14); e.rotation.y = Math.PI / 2; }
    rp = H.grp(RM, 0, 1.15, 0.22); H.rod(0.05, 4.6, 'steel', rp, 0, -2.4, 0); H.turned([[0, -0.1], [0.5, -0.08], [0.66, 0], [0.5, 0.08], [0, 0.1]], 'brass', rp, 0, -4.7, 0, {rot: [Math.PI / 2, 0, 0]}); H.plate([[-0.95, -0.72], [-0.82, -1.15], [-0.7, -0.75], [0, -0.42], [0.7, -0.75], [0.82, -1.15], [0.95, -0.72], [0, -0.18]], 0.12, 'cut', rp, 0, 0, -0.16, {b: 0.02}); H.rod(0.1, 0.4, 'chrome', rp, 0, 0, 0, 'z');
    rm = H.grp(RM, 0, 2.9, 0.62); rh = H.grp(RM, 0, 2.9, 0.54); for (const [p, s] of [[rm, 0.38], [rh, 0.38]]) { const e = H.grp(p); e.scale.setScalar(s); p === rm ? mkMin(e) : mkHour(e); }
    lumpE = H.grp(rm); for (let i = 0; i < 7; i++) H.add(blob(0.13 + 0.06 * hs(i, 2), i + 9, 0.2, 1.4, 1, 1, 1, 1), snow, lumpE, 0.12, 0.35 + i * 0.12, 0.06);
    const l = new THREE.PointLight('#ffd09a', 120, 22, 1.6); l.position.set(3.4, 4.2, 6); RM.add(l); const l2 = new THREE.PointLight('#ff9d4a', 16, 8, 1.6); l2.position.set(3.6, 0.2, 1.0); RM.add(l2); }
  bake(RT); bake(core); bake(CUTS);
  const SG = H.grp(RT); SG.rotation.y = Math.PI / 2; const sM = H.grp(SG, 0, 0, 6.55), sH = H.grp(SG, 0, 0, 6.35); mkMin(sM); mkHour(sH); bake(sM); bake(sH); // стрелки правого циферблата идут вместе с передними

  const pend = (t) => A7 * Math.sin(W4 * t);
  // угол рычага (по модулю): ждёт на HI, маятник отводит его, потом рычаг падает вместе с маятником до LO и там ждёт подъёма колесом
  const armAt = (t, s) => { const c = ((t / 4 - (s > 0 ? 0 : 0.5)) % 1 + 1) % 1, th = Math.sin(c * 6.2832), up = Math.asin(HI) / 6.2832, dn = 0.5 - Math.asin(LO) / 6.2832, lift = 0.5 + up; if (c < up) return HI; if (c < dn) return th; if (c < lift) return LO; return lerp(LO, HI, sm((c - lift) / 0.07)); };
  const wheelAt = (t) => { const u = t / 2 - Math.asin(HI) / Math.PI, n = Math.floor(u); return (n + sm((u - n) / 0.14)) * Math.PI / 3; };
  const animate = (q) => {
    const t = q.t ?? 0, st = q.set ?? 0, ok = sm(q.open ?? 0), op = ok > 0.002; EXT.visible = st < 0.5; RM.visible = !EXT.visible;
    if (RM.visible) { const di = sm(q.die ?? 0), th = 0.12 * (1 - di) * Math.sin(Math.PI * t); rp.rotation.z = th; const tg = Math.min(t, q.tstop ?? 1e9), u = tg - Math.floor(tg); rg.rotation.z = -(Math.floor(tg) + sm(u / 0.25)) * Math.PI / 18; rm.rotation.z = -((q.rmm ?? 52) / 60) * 6.2832; rh.rotation.z = -(23 + (q.rmm ?? 52) / 60) / 12 * 6.2832; const lu = q.lump ?? 0; lumpE.visible = lu > 0.01; const a = rm.rotation.z, f = (1 - Math.min(1, lu)) ** 1 * 5; lumpE.position.set(Math.sin(a) * f, Math.cos(a) * f, f * 0.12); return; }
    RT.visible = ok < 0.999; RT.position.set(0.02 + 1.6 * sm(ok / 0.25), 0, -46 * sm((ok - 0.08) / 0.92)); CUTS.visible = op; ME.visible = op; L1.forEach((l, i) => (l.intensity = op ? l.userData.i * Math.max(i === 3 ? 0.5 : 0, Math.min(1, ok * 2)) : i === 3 ? 20 : 0));
    // стрелки
    const mm = q.mm ?? 50, a = -(mm / 60) * 6.2832 + (q.jit ?? 0) * 0.012 * (Math.sin(t * 5.2) + 0.5 * Math.sin(t * 8.1)); mH.rotation.z = a; hH.rotation.z = -(23 + mm / 60) / 12 * 6.2832; sM.rotation.z = a; sH.rotation.z = hH.rotation.z;
    const sn = q.sn ?? 1, sl = q.sl ?? 0, dx = -Math.sin(a), dy = -Math.cos(a); SN.forEach((o, i) => { const k = sm(sn * 1.8 - (i / 17) * 0.8), u = Math.max(0, sl * 1.45 - o.d), d = 26 * u * u; o.e.visible = k > 0.01 && d < 40; o.e.scale.setScalar(Math.max(0.01, k)); o.e.position.set(o.x + dx * d, o.y + dy * d, 0.08 + 0.9 * u); });
    // механизм
    const run = q.run ?? 1, wa = run ? wheelAt(t) : wheelAt(q.t0w ?? 0); ew.rotation.x = -wa; p3.rotation.x = -wa; g2.rotation.x = p2.rotation.x = wa * 8 / 30; g1.rotation.x = drum.rotation.x = -wa * 8 / 30 * 13 / 54; bv.rotation.z = shaftM.rotation.z = wa * 0.1;
    const th = pend(t); pen.rotation.x = -th; // +z при th > 0
    arms.forEach((g, i) => { const s = i ? 1 : -1; let v = armAt(t, s); if (!run) v = Math.max(LO, s * th / A7); g.rotation.x = -s * v * A7; }); armM.emissiveIntensity = 0.7 * (q.ag ?? 0);
    const co = q.coin ?? 0, cu = Math.min(1, co / 0.55), bo = co > 0.55 ? Math.abs(Math.sin((co - 0.55) * 14)) * Math.exp(-(co - 0.55) * 14) * 0.08 : 0; c5.visible = co > 0.001; c5.position.y = -3.257 + 3.0 * (1 - cu * cu) + bo; c5.rotation.set((1 - cu) * 1.1, 0, (1 - cu) * 0.5);
    cold(t * 0.22, q.cold ?? 0);
    // колокол: замах, удар, отскок
    const hit = q.hit ?? 0, n = Math.floor(hit), u = hit - n, back = 0.34, hu = u < 0.7 ? sm(u / 0.7) * back : u < 0.86 ? back - (back + 0.2) * ((u - 0.7) / 0.16) ** 2 : -0.2 + 0.2 * sm((u - 0.86) / 0.14); ham.rotation.x = hu;
    const since = hit > 0.86 ? (u >= 0.86 ? u - 0.86 : u + 0.14) : 9; bell.rotation.x = since < 3 ? -0.05 * Math.sin(since * 16) * Math.exp(-since * 2.2) : 0;
    waves.forEach((e, i) => { const w = since - i * 0.16, k = !op && w > 0 && w < 1 ? w : 0; e.visible = k > 0; e.scale.setScalar(7 + 46 * k); e.position.y = 9.6; e.material.opacity = 0.7 * Math.min(1, k * 8) * (1 - k) ** 1.4; });
    const ci = q.city ?? 0; cityM.forEach((m) => (m.emissiveIntensity = lerp(0.55, 2.0, ci)));
    const on = q.fl ?? 1; for (let i = 0; i < NF; i++) { const v = 1.5 + hs(i, 3), z = 7.6 + hs(i, 5) * 5.6, y = 18 - (((hs(i, 1) * 36 + t * v) % 36) + 36) % 36, x = -17 + (((hs(i, 2) * 34 + t * 0.9 + 0.7 * Math.sin(t * 0.7 + i)) % 34) + 34) % 34, e = Math.min(1, (18 - Math.abs(y)) / 2, (17 - Math.abs(x)) / 2); FD.position.set(x, y, z); FD.scale.setScalar(Math.max(0.001, e * on * (0.045 + 0.05 * hs(i, 6)))); FD.updateMatrix(); fl.setMatrixAt(i, FD.matrix); } fl.instanceMatrix.needsUpdate = true;
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
