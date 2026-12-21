// @ts-nocheck
// Мир «Снег — шуба для земли» (22.12, «ШТА?!»): дачный двор зимой, 1 ед. = 1 м. Постоянный разрез по z=0.
// Слева и справа — сугроб 0,55 м (срез снега с прослойками), посередине расчищенная дорожка к дому.
// В срезе земли: мёрзлый слой (голубой) — под снегом около 0,5 м, под дорожкой растёт до 1,15 м (q.deep);
// водопровод на глубине 1 м (полтрубы торчит из среза), под дорожкой обрастает льдом (q.ice).
// q: t, therm (градусники 0..1), tAir, tSnow, tPath (°C), lens (лупа со снежинками 0..1), heat (оранжевые стрелки снизу 0..1),
//    cold (синие стрелки сверху 0..1), frost (мёрзлый слой 0..1), deep (0..1 промерзание под дорожкой), pipe (0..1), flow (0..1), ice (0..1)
import * as THREE from 'three';
import {makeKit, cutFace, hills, fence, house, rnd, sm, lerp, hash3, vnoise} from '../kit';

export const NEAR = 0.3;
const cl = (v) => Math.min(1, Math.max(0, v));
const DS = THREE.DoubleSide;
const H = 0.55, PL0 = 1.2, PL1 = 2.8, PC = (PL0 + PL1) / 2; // сугроб, дорожка
const LV = [null, -0.32, -0.95, -1.9, -3.1, -12];
const LAYERS = ['soil', 'loam', 'clay', 'sand', 'rock'];
const bound = (k, x) => (k === 0 ? 0 : LV[k] + 0.06 * Math.sin(x * 0.9 + k * 1.7));
const PY = -1.0, PR = 0.1; // труба
const FS = 0.5, FP = 1.15; // глубина промерзания: под снегом / под дорожкой
const pathW = (x) => sm((x - (PL0 - 0.7)) / 0.7) * sm(((PL1 + 0.7) - x) / 0.7);

export const T = {
  snow: [-3.2, 0.62, -1.5], path: [PC, 0.05, -2.5], ground: [-1.0, -0.25, 0.05], frost: [-4.5, -0.42, 0.05], frostPath: [PC, -1.05, 0.05],
  pipe: [-4.2, PY + 0.05, 0.12], ice: [PC, PY + 0.1, 0.16], house: [PC, 4, -22], bed: [-7.6, 0.95, -3], tAir: [-4.6, 1.75, -0.6], lens: [-3.5, 0.3, 0.3],
  deepWarm: [-1.5, -2.5, 0.05],
};
export const CAMS = {
  cover: {pos: [-5.2, 1.5, 8.2], look: [0.6, -0.35, -1], fov: 42},
  cutHi: {pos: [0.4, 1.3, 7.6], look: [0.6, -0.05, -1], fov: 42},
  path: {pos: [3.4, 1.0, 5.4], look: [PC, -0.35, -1], fov: 42},
  wide: {pos: [2.6, 3.3, 14], look: [1.2, 0.4, -10], fov: 42},
  lens: {pos: [-3.5, 0.5, 2.9], look: [-3.5, 0.3, 0], fov: 42},
  deep: {pos: [0.6, -0.1, 7.4], look: [0.6, -0.55, 0], fov: 42},
  low: {pos: [0.6, -0.4, 7.0], look: [0.6, -0.8, 0], fov: 42},
  pipeL: {pos: [-0.6, -0.85, 4.6], look: [0.9, -1.0, 0], fov: 42},
  bed: {pos: [-8.6, 1.9, 2.6], look: [-7.6, 0.7, -3], fov: 42},
  ask: {pos: [-1.2, 1.3, 9.0], look: [0.6, -0.3, -1], fov: 42},
};
export const ORBITS = {
  hook: {c: [0.6, -0.1, -1], r: [11, 8.2], h: [3.0, 1.4], a: [-42, -8], fov: 42},
  mid: {c: [0.6, -0.3, -1], r: [8.8, 8.8], h: [1.6, 1.3], a: [22, -18], fov: 42},
  fin: {c: [0.6, -0.1, -1], r: [8.2, 11], h: [1.4, 3.0], a: [-8, -42], fov: 42},
};

const arrowGeo = (len, w) => { const s = new THREE.Shape(), hw = w / 2, hl = w * 1.1; s.moveTo(0, -hw * 0.45); s.lineTo(len - hl, -hw * 0.45); s.lineTo(len - hl, -hw); s.lineTo(len, 0); s.lineTo(len - hl, hw); s.lineTo(len - hl, hw * 0.45); s.lineTo(0, hw * 0.45); s.closePath(); return new THREE.ShapeGeometry(s); };
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return {t, c}; };

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 80; scene.fog.far = 240; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -30; c.right = 30; c.top = 30; c.bottom = -30; c.far = 140; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, {soil: '#5e4232', loam: '#86603f', clay: '#b07a52', sand: '#d2b582', rock: '#8a8fa6', grass: '#eef2f7',
    hillMid: '#e6edf4', hillFar: '#d9e3ee', snowF: '#f2f6fb', pathG: '#b4aa9c', pipeM: '#5c6f86', iceS: '#cfeaf8', stem: '#6b4a34', post: '#7a5638',
    burlap: '#b99a6a', barrel: '#6f8fae', shovel: '#c0413a', board: '#fbf6ec'});
  const {add, box, cyl, blob, tree, fir, cloud, smoke, M} = K;

  // ── срез земли
  cutFace(K, LAYERS, bound, -60, 60, [], 0, 0.25);
  { const r = rnd(3); for (let i = 0, n = 0; i < 400 && n < 30; i++) { const x = lerp(-30, 30, r()), y = lerp(-9, -0.4, r()), rr = 0.1 + r() * 0.2;
    if (Math.abs(y - PY) < 0.35 || (y > -1.4 && Math.abs(x) < 4.5)) continue; add(blob(rr, n, 0.25, 1.3, 1.3, 0.8, 0.5), 'stone', x, y, 0.03, {cast: false, rot: [0, 0, r() * 3]}); n++; } }

  // ── сугроб: два вытянутых профиля (срез с прослойками спереди), между ними дорожка
  const cutTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#f3f7fb'; g.fillRect(0, 0, w, h); const r = rnd(41);
    for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#e8eff7' : '#eef3f9'; const y = 20 + i * 50 + r() * 14; g.fillRect(0, y, w, 6 + r() * 6); }
    for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? '#ffffff' : '#d6e3ef'; g.fillRect(r() * w, r() * h, 2, 2); } }).t;
  cutTex.wrapS = cutTex.wrapT = THREE.RepeatWrapping; cutTex.repeat.set(1, 1.6);
  const capM = new THREE.MeshStandardMaterial({map: cutTex, roughness: 1, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.32});
  const topM = new THREE.MeshStandardMaterial({color: '#f1f5fa', roughness: 0.95, flatShading: true});
  const prof = (x0, x1, bankX) => { const s = new THREE.Shape(), N = Math.ceil((x1 - x0) / 0.25); s.moveTo(x0, 0);
    for (let i = 0; i <= N; i++) { const x = lerp(x0, x1, i / N); const b = 0.32 * Math.exp(-(((x - bankX) / 0.45) ** 2)); s.lineTo(x, H + b + 0.04 * Math.sin(x * 1.3) + 0.03 * Math.sin(x * 3.1 + 1)); }
    s.lineTo(x1, 0); s.closePath(); return s; };
  for (const [x0, x1, bx] of [[-60, PL0, PL0 - 0.35], [PL1, 60, PL1 + 0.35]]) {
    const g = new THREE.ExtrudeGeometry(prof(x0, x1, bx), {depth: 70, bevelEnabled: false});
    const m = new THREE.Mesh(g, [capM, topM]); m.position.z = -70; m.castShadow = m.receiveShadow = true; scene.add(m); }
  // дорожка (утоптанная мёрзлая земля), к дому
  box(PL1 - PL0 + 0.02, 0.03, 69.9, 'pathG', PC, 0.015, -0.06 - 34.95, {r: 0.005, cast: false});
  { const r = rnd(8); for (let i = 0; i < 14; i++) add(new THREE.CircleGeometry(0.12 + r() * 0.2, 9), 'iceS', PL0 + 0.25 + r() * 1.1, 0.034, -0.6 - r() * 18, {rot: [-Math.PI / 2, 0, 0], cast: false}); }
  // земля дальше и холмы
  hills(K, 'hillMid', -69.5, -110, (x, z) => H + 6 * sm((-z - 69.5) / 30) * (0.55 + 0.45 * Math.sin(x * 0.07 + 0.8)) + vnoise(x * 0.12, 0, z * 0.12), 3);
  hills(K, 'hillFar', -105, -200, (x, z) => 4 + 18 * sm((-z - 105) / 60) * (0.55 + 0.45 * Math.sin(x * 0.04 + 2.5)) + 2 * vnoise(x * 0.06, 3, z * 0.06), 6);

  // ── дом с дымом, забор, деревья, мелочи
  { const g = new THREE.Group(); g.position.set(PC, H - 0.15, -24); scene.add(g); house(K, 0, -3, 3, {parent: g, wall: 'log', snow: true}); }
  const hsmoke = smoke(PC + 0.9, 6.6, -25, 6, 1.2);
  const Sf = () => H - 0.12;
  fence(K, Sf, -26, -3.5, -14, true); fence(K, Sf, 7.5, 28, -14, true);
  for (const [x, z, h, s] of [[-9, -9, 5.5, 31], [10, -18, 6.5, 32], [-18, -30, 7, 33], [19, -34, 6, 34], [-4, -42, 7.5, 35], [24, -24, 6.5, 36]]) tree(x, H - 0.1, z, h, 2.4, s, {bare: true});
  { const r = rnd(9); for (let i = 0, n = 0; i < 300 && n < 28; i++) { const x = lerp(-55, 55, r()), z = lerp(-66, -34, r()); if (Math.abs(x - PC) < 8) continue; fir(x, H - 0.1, z, 1.8 + r() * 1.4, true); n++; } }
  const clouds = [cloud(sky, -24, 30, -90, 4, 51), cloud(sky, 16, 34, -100, 5, 52), cloud(sky, 40, 28, -80, 3.6, 53)];
  // лопата в сугробе у дорожки, бочка с шапкой снега, санки
  { const g = new THREE.Group(); g.position.set(PL1 + 0.55, H + 0.2, -1.6); g.rotation.set(0.12, 0.3, -0.18); scene.add(g);
    cyl(0.03, 0.03, 1.3, 'post', 0, 0.55, 0, {parent: g, seg: 6}); box(0.42, 0.5, 0.04, 'shovel', 0, -0.2, 0, {parent: g, r: 0.02}); box(0.3, 0.05, 0.05, 'post', 0, 1.2, 0, {parent: g, r: 0.01}); }
  cyl(0.33, 0.33, 0.9, 'barrel', 5.6, H + 0.2, -4.5, {seg: 14}); add(blob(0.36, 91, 0.12, 1.3, 1, 0.45, 1), 'snowF', 5.6, H + 0.7, -4.5, {cast: false});
  { const g = new THREE.Group(); g.position.set(-1.2, H + 0.02, -6); g.rotation.y = 0.6; scene.add(g);
    for (const s of [-1, 1]) K.tube([[-0.6, 0.03, s * 0.22], [0.5, 0.03, s * 0.22], [0.7, 0.15, s * 0.22]], 0.025, 'shovel', {parent: g, n: 10, rs: 5});
    box(1.0, 0.04, 0.5, 'post', 0, 0.2, 0, {parent: g, r: 0.01}); for (const x of [-0.4, 0.3]) for (const s of [-1, 1]) box(0.04, 0.17, 0.04, 'shovel', x, 0.11, s * 0.22, {parent: g, r: 0.005}); }
  // клумба: деревянный бортик, холм снега, укрытые мешковиной розы
  { const BX = -7.6, BZ = -3; for (const [dx, dz, w, d] of [[0, 1.0, 2.6, 0.08], [0, -1.0, 2.6, 0.08], [1.3, 0, 0.08, 2.0], [-1.3, 0, 0.08, 2.0]]) box(w, 0.3, d, 'post', BX + dx, H + 0.1, BZ + dz, {r: 0.02});
    add(blob(1.0, 77, 0.1, 1.2, 1.25, 0.5, 0.95), 'snowF', BX, H + 0.05, BZ, {cast: true});
    for (const [dx, dz, h] of [[-0.6, 0.2, 0.9], [0.1, -0.2, 1.05], [0.7, 0.25, 0.85]]) { cyl(0.02, 0.26, h, 'burlap', BX + dx, H + 0.35 + h / 2, BZ + dz, {seg: 9}); cyl(0.03, 0.03, 0.06, 'rope', BX + dx, H + 0.35 + h * 0.8, BZ + dz, {seg: 6});
      add(blob(0.17, 300 + dx * 10, 0.1, 1.2, 1, 0.5, 1), 'snowF', BX + dx, H + 0.33 + h, BZ + dz, {cast: false}); } }
  // ── градусники
  const thermo = (x, y, z, w, hgt, post) => { const {t, c} = canvasTex(200, 330, () => {}); const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
    box(w + 0.07, hgt + 0.08, 0.05, 'woodDark', 0, 0, -0.035, {parent: g, r: 0.02});
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, hgt), new THREE.MeshBasicMaterial({map: t})); face.renderOrder = 8; g.add(face);
    let last = null; const draw = (v) => { const r = Math.round(v); if (r === last) return; last = r; const ctx = c.getContext('2d'); ctx.fillStyle = '#fbf6ec'; ctx.fillRect(0, 0, 200, 330);
      ctx.strokeStyle = '#3a3f4c'; ctx.lineWidth = 6; ctx.strokeRect(5, 5, 190, 320);
      ctx.fillStyle = '#e8edf2'; ctx.fillRect(28, 40, 24, 230); ctx.beginPath(); ctx.arc(40, 282, 22, 0, 7); ctx.fillStyle = '#d8382e'; ctx.fill();
      const hh = Math.max(0, Math.min(1, (r + 40) / 50)) * 220; ctx.fillRect(32, 272 - hh, 16, hh + 5);
      ctx.font = 'bold 86px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = r > 0 ? '#d0482e' : '#2f6fc4'; ctx.fillText((r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r), 125, 196);
      ctx.font = 'bold 44px sans-serif'; ctx.fillText('°C', 125, 250); t.needsUpdate = true; };
    if (post) cyl(0.05, 0.05, 1.6, 'post', 0, -1.1, -0.08, {parent: g, seg: 6});
    return {g, draw}; };
  const tAir = thermo(-4.6, 1.75, -0.6, 0.55, 0.9, true), tSnow = thermo(-1.1, -0.45, 0.05, 0.46, 0.7, false), tPath = thermo(PC, -0.45, 0.05, 0.46, 0.7, false);

  // ── мёрзлый слой в срезе (динамическая полоса) и линия промерзания
  const X0 = -14, X1 = 16, DX = 0.1, NX = Math.round((X1 - X0) / DX);
  const frM = new THREE.MeshBasicMaterial({color: '#d6ecfa', transparent: true, opacity: 0, depthWrite: false});
  const lnM = new THREE.MeshBasicMaterial({color: '#e9f6ff', transparent: true, opacity: 0, depthWrite: false});
  const mkStrip = (mat, ro, z) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NX * 18), 3)); const m = new THREE.Mesh(g, mat); m.position.z = z; m.renderOrder = ro; m.frustumCulled = false; scene.add(m); return g; };
  const frG = mkStrip(frM, 5, 0.015), lnG = mkStrip(lnM, 6, 0.02);
  const fillStrip = (g, fa, fb) => { const p = g.attributes.position.array; let o = 0;
    for (let i = 0; i < NX; i++) { const xa = X0 + i * DX, xb = xa + DX, [a0, a1] = fa(xa), [b0, b1] = fa(xb);
      for (const [x, y] of [[xa, a0], [xb, b0], [xb, b1], [xa, a0], [xb, b1], [xa, a1]]) { p[o++] = x; p[o++] = y; p[o++] = 0; } }
    g.attributes.position.needsUpdate = true; };
  // кристаллики льда в мёрзлом слое — неподвижные точки, видны внутри слоя
  const crys = []; { const r = rnd(55); const gm = new THREE.CircleGeometry(0.03, 6); const cm = new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0, depthWrite: false});
    for (let i = 0; i < 160; i++) { const m = new THREE.Mesh(gm, cm); const x = lerp(X0 + 0.2, X1 - 0.2, r()), y = -0.05 - r() * 1.15; m.position.set(x, y, 0.025); m.renderOrder = 7; scene.add(m); crys.push({m, x, y}); } crys.cm = cm; }

  // ── труба водопровода (полцилиндра торчит из среза), стрелки воды, лёд под дорожкой
  const pipeGeo = new THREE.CylinderGeometry(PR, PR, X1 - X0, 14, 1, false); pipeGeo.rotateZ(Math.PI / 2); pipeGeo.translate((X1 - X0) / 2, 0, 0);
  const pipeM = add(pipeGeo, 'pipeM', X0, PY, 0, {mat: {smooth: true}});
  const iceSleeve = add(new THREE.CylinderGeometry(PR + 0.06, PR + 0.06, PL1 - PL0 + 1.4, 14, 1, false), 'iceS', PC, PY, 0, {rot: [0, 0, Math.PI / 2], mat: {smooth: true, rough: 0.2}});
  const waterM = new THREE.MeshBasicMaterial({color: '#2f8fe0', side: DS, transparent: true, opacity: 0.95, depthWrite: false});
  const wArr = []; for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(arrowGeo(0.5, 0.16), waterM); m.position.set(0, PY, PR + 0.03); m.renderOrder = 11; scene.add(m); wArr.push(m); }

  // ── стрелки тепла снизу и холода сверху
  const hotM = new THREE.MeshBasicMaterial({color: '#f07a3c', side: DS, transparent: true, opacity: 0.92, depthWrite: false});
  const coldM = new THREE.MeshBasicMaterial({color: '#3f7fd6', side: DS, transparent: true, opacity: 0.92, depthWrite: false});
  const hot = [], cold = [];
  for (const [x, top] of [[-2.0, -0.12], [-0.2, -0.12], [PC, 1.3], [3.7, -0.12], [-4.2, -0.12], [5.6, -0.12]]) { const len = top + 2.75; const m = new THREE.Mesh(arrowGeo(len, 0.36), hotM); m.position.set(x, -2.75, 0.06); m.rotation.z = Math.PI / 2; m.renderOrder = 12; scene.add(m); hot.push({m, x}); }
  for (const [x, bot] of [[-0.2, H + 0.12], [3.8, H + 0.12], [PC, -0.95], [-2.4, H + 0.12]]) { const len = 2.9 - bot; const m = new THREE.Mesh(arrowGeo(len, 0.36), coldM); m.position.set(x, 2.9, 0.5); m.rotation.z = -Math.PI / 2; m.renderOrder = 12; scene.add(m); cold.push({m}); }

  // ── лупа: снег под увеличением — ледяные звёздочки и воздух между ними
  const lensTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#cfe6f7'; g.fillRect(0, 0, w, h); const r = rnd(9);
    g.strokeStyle = '#ffffff'; g.lineCap = 'round';
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const cx = 70 + i * 125 + (j % 2) * 40 + (r() - 0.5) * 20, cy = 60 + j * 105 + (r() - 0.5) * 20, R = 34 + r() * 14, a0 = r();
      g.lineWidth = 7; for (let k = 0; k < 6; k++) { const a = a0 + k * Math.PI / 3, ex = cx + Math.cos(a) * R, ey = cy + Math.sin(a) * R; g.beginPath(); g.moveTo(cx, cy); g.lineTo(ex, ey); g.stroke();
        g.lineWidth = 5; for (const s of [-1, 1]) { const mx = cx + Math.cos(a) * R * 0.6, my = cy + Math.sin(a) * R * 0.6; g.beginPath(); g.moveTo(mx, my); g.lineTo(mx + Math.cos(a + s * 0.8) * R * 0.32, my + Math.sin(a + s * 0.8) * R * 0.32); g.stroke(); } g.lineWidth = 7; } }
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(96, h - 92, w - 192, 66); g.font = 'bold 48px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#2f6fc4'; g.fillText('90 % воздух', w / 2, h - 42); }).t;
  const lensG = new THREE.Group(); lensG.position.set(-3.5, 0.32, 0.3); scene.add(lensG);
  const lensF = new THREE.Mesh(new THREE.CircleGeometry(0.5, 40), new THREE.MeshBasicMaterial({map: lensTex})); lensF.renderOrder = 13; lensG.add(lensF);
  const lensR = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.57, 40), new THREE.MeshBasicMaterial({color: '#3a3f4c'})); lensR.position.z = 0.01; lensR.renderOrder = 14; lensG.add(lensR);

  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    hsmoke(t, 0.9);
    const th = sm(q.therm ?? 1); for (const b of [tAir, tSnow, tPath]) { b.g.visible = th > 0.02; b.g.scale.setScalar(Math.max(0.01, th)); }
    tAir.draw(q.tAir ?? -30); tSnow.draw(q.tSnow ?? -5); tPath.draw(q.tPath ?? -22);
    const fr = cl(q.frost ?? 1), dp = sm(q.deep ?? 1);
    const D = (x) => lerp(FS, lerp(FS, FP, dp), pathW(x)) + 0.04 * Math.sin(x * 2.3);
    frM.opacity = 0.62 * sm(fr); lnM.opacity = 0.95 * sm(fr);
    fillStrip(frG, (x) => [-D(x) * sm(fr * 1.2), -0.005]);
    fillStrip(lnG, (x) => { const y = -D(x) * sm(fr * 1.2); return [y - 0.025, y + 0.025]; });
    frM.visible = lnM.visible = fr > 0.01;
    crys.cm.opacity = 0.8 * sm(fr); crys.forEach(({m, x, y}) => { m.visible = fr > 0.01 && y > -D(x) * sm(fr * 1.2) + 0.04; });
    const pp = sm(q.pipe ?? 1); pipeM.visible = pp > 0.01; pipeM.scale.x = Math.max(0.001, pp);
    const ic = sm(q.ice ?? 0); iceSleeve.visible = ic > 0.02; iceSleeve.scale.set(Math.max(0.01, ic), Math.max(0.01, ic), Math.max(0.01, ic));
    const fl = cl(q.flow ?? 0), stopX = ic > 0.3 ? PL0 - 0.75 : X1 - 0.6, x0 = X0 + 0.6;
    wArr.forEach((m, i) => { const u = ((t * 0.12 + i / wArr.length) % 1 + 1) % 1, x = lerp(x0, X1 - 0.6, u); const ok = x < stopX && x < X0 + (X1 - X0) * pp - 0.6; m.visible = fl > 0.02 && ok; m.position.x = x; m.scale.setScalar(Math.max(0.01, fl)); });
    const ht = cl(q.heat ?? 0); hot.forEach(({m}, i) => { const v = sm(ht * 1.5 - (i % 3) * 0.17); m.visible = v > 0.02; m.scale.set(Math.max(0.01, v), 1, 1); });
    const cd = cl(q.cold ?? 0); cold.forEach(({m}, i) => { const v = sm(cd * 1.4 - (i % 2) * 0.2); m.visible = v > 0.02; m.scale.set(Math.max(0.01, v), 1, 1); });
    const ln = sm(q.lens ?? 0); lensG.visible = ln > 0.02; lensG.scale.setScalar(Math.max(0.01, ln));
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
