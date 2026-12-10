// @ts-nocheck
// Мир «Топ-5 самых высоких флагштоков» (10.12, копия truby): город с проспектом (1 ед. = 10 м), пять мачт в ряд слева направо 5 → 1.
// Душанбе 165 (дворец Нации с золотым куполом, горы) · Джидда 171 (13 фонарей кольцом, пальмы) · Петербург 175 (три мачты: Россия, империя, СССР)
// Баку 195 + постамент = 201,19 (самый большой флаг 40×80, «огненные» башни) · Каир 201,952 (пустыня, мечеть с минаретами).
// q: b5..b1 — 0..0.3 мачта растёт, 0.3..0.6 флаг поднимается, 0.62..1 лента; b2base — лента Баку дотягивается до земли; lvl — уровень Каира.
import * as THREE from 'three';
import {makeKit, cutFace, ground, hills, rnd, sm, lerp, hash3, vnoise} from '../kit';

const K = 1 / 10, Z = -7;
export function S(x, z) { return 0.05 * Math.sin(x * 0.3 + z * 0.2) * sm((-z - 2) / 4) + 1.5 * sm((-z - 30) / 12); }
const B = [(x) => S(x, 0), (x) => S(x, 0) - 0.4, (x) => -1.6 - 0.1 * Math.sin(x * 0.7), (x) => -4.4 + 0.3 * Math.sin(x * 0.3), (x) => -11 + 0.4 * Math.sin(x * 0.2), () => -32];
const LAYERS = ['asphalt', 'gravel', 'clay', 'rock', 'deep'];
const PED = 0.61; // постамент Баку: 201,19 − 195,07 м
export const POLES = [
  {key: 'b5', x: -28, z: Z, h: 165 * K, fw: 6, fh: 3, fl: 'tj', rb: 0.2},
  {key: 'b4', x: -14, z: Z, h: 171 * K, fw: 4.95, fh: 3.3, fl: 'sa', rb: 0.21},
  {key: 'b3', x: 0, z: Z, h: 175 * K, fw: 3.6, fh: 2.4, fl: 'ru', rb: 0.2},
  {key: 'b2', x: 14, z: Z, h: 195.07 * K, fw: 8, fh: 4, fl: 'az', rb: 0.24, base: PED},
  {key: 'b1', x: 28, z: Z, h: 201.95 * K, fw: 6, fh: 4, fl: 'eg', rb: 0.24},
];
// Петербург: ещё две мачты рядом (империя, СССР)
const SPB = [{x: -3.2, z: Z - 3.4, fl: 'ri'}, {x: 3.2, z: Z + 0.2, fl: 'su'}];
const tip = (p) => [p.x, (p.base || 0) + p.h - 0.4, p.z];
const fc = (p) => [p.x + p.fw * 0.5, (p.base || 0) + p.h - 0.3 - p.fh * 0.5, p.z + 0.2];
export const T = {b5: tip(POLES[0]), b4: tip(POLES[1]), b3: tip(POLES[2]), b2: tip(POLES[3]), b1: tip(POLES[4]),
  f5: fc(POLES[0]), f4: fc(POLES[1]), f3: fc(POLES[2]), f2: fc(POLES[3]), f1: fc(POLES[4]),
  palace: [-28, 3.2, -17], lamps: [-12.6, 0.9, Z + 2.2], ri: [-3.2 + 1.8, 16.2, Z - 3.4], su: [3.2 + 1.8, 16.2, Z + 0.2],
  ped: [14.9, 0.35, Z + 1.4], mosque: [33.5, 3.4, -16], b2low: [14, 0.2, Z], lvl: [21, 20.2, Z]};
const cam = (x, y, d, dx = 5, lx = 2) => ({pos: [x + dx, y + 1.5, d], look: [x + lx, y, Z], fov: 40});
export const CAMS = {
  hook: {pos: [38, 18.5, 12], look: [31, 18.2, -7], fov: 40},
  hook2: {pos: [40, 15, 26], look: [30, 15, -7], fov: 40},
  wide: {pos: [36, 14, 52], look: [23, 12, -7], fov: 40},
  b5: cam(-28, 11, 26), b4: cam(-14, 11.5, 26), b3: cam(0, 11.5, 28), b2: cam(14, 12.5, 30, 6, 3), b1: cam(28, 12.5, 30, 6, 2),
  duel: {pos: [21, 15, 50], look: [21, 14.5, -7], fov: 40},
  cover: {pos: [37, 16.5, 18], look: [30.5, 16.5, -7], fov: 40},
};

// ── флаги: рисуются на холсте (древко слева)
function flagTex(kind) {
  const c = document.createElement('canvas'); c.width = 600; c.height = 400; const g = c.getContext('2d'), W = 600, H = 400;
  const stripes = (cols, w = null) => { const ws = w || cols.map(() => 1), s = ws.reduce((a, b) => a + b, 0); let y = 0; cols.forEach((col, i) => { const hh = H * ws[i] / s; g.fillStyle = col; g.fillRect(0, y, W, hh + 1); y += hh; }); };
  const star = (x, y, r, n = 5, k = 0.45, rot = -Math.PI / 2) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, rr = i % 2 ? r * k : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); };
  if (kind === 'tj') { stripes(['#cc0000', '#ffffff', '#006600'], [2, 3, 2]); g.fillStyle = '#f8c300';
    g.beginPath(); g.moveTo(268, 222); g.lineTo(272, 196); g.lineTo(286, 212); g.lineTo(300, 188); g.lineTo(314, 212); g.lineTo(328, 196); g.lineTo(332, 222); g.closePath(); g.fill(); g.fillRect(268, 222, 64, 8);
    for (let i = 0; i < 7; i++) { const a = Math.PI * (1.15 + i * 0.7 / 6), x = 300 + Math.cos(a) * 70, y = 215 + Math.sin(a) * 52; star(x, y, 11); } }
  else if (kind === 'sa') { g.fillStyle = '#006c35'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffffff';
    g.font = 'bold 78px "DejaVu Sans", "Noto Naskh Arabic", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('لا إله إلا الله محمد رسول الله', 300, 165, 470);
    g.fillRect(150, 268, 300, 12); g.beginPath(); g.moveTo(450, 262); g.lineTo(478, 274); g.lineTo(450, 286); g.fill(); g.fillRect(140, 258, 10, 32); g.fillRect(110, 268, 32, 12); }
  else if (kind === 'ru') stripes(['#ffffff', '#0039a6', '#d52b1e']);
  else if (kind === 'ri') stripes(['#1a1a1a', '#f6c600', '#ffffff']);
  else if (kind === 'su') { g.fillStyle = '#cc0000'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffd700'; g.strokeStyle = '#ffd700';
    star(105, 48, 26, 5, 0.5); g.strokeStyle = '#ffd700'; g.lineWidth = 3; // контур звезды
    g.lineWidth = 13; g.beginPath(); g.arc(108, 122, 40, Math.PI * 0.95, Math.PI * 2.35); g.stroke();
    g.save(); g.translate(108, 128); g.rotate(-Math.PI / 4); g.fillRect(-6, -42, 12, 82); g.fillRect(-20, -52, 40, 18); g.restore(); }
  else if (kind === 'az') { stripes(['#00b5e2', '#ef3340', '#509e2f']); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(285, 200, 50, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ef3340'; g.beginPath(); g.arc(298, 200, 41, 0, Math.PI * 2); g.fill(); g.fillStyle = '#ffffff'; star(342, 200, 22, 8, 0.48, 0); }
  else if (kind === 'eg') { stripes(['#ce1126', '#ffffff', '#111111']); g.fillStyle = '#c09300';
    g.beginPath(); g.moveTo(300, 150); g.quadraticCurveTo(240, 160, 250, 225); g.lineTo(286, 245); g.lineTo(300, 262); g.lineTo(314, 245); g.lineTo(350, 225); g.quadraticCurveTo(360, 160, 300, 150); g.fill();
    g.beginPath(); g.arc(300, 150, 13, 0, Math.PI * 2); g.fill(); g.fillStyle = '#ffffff'; g.fillRect(288, 190, 24, 30); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function build(scene, sky) {
  const Kc = makeKit(scene, {asphalt: '#6f7177', gravel: '#9a948c', clay: '#c98a5c', rock: '#8a8fa6', deep: '#77707c', grass: '#a9b868', sandG: '#e2c48e',
    concrete: '#d6cfc2', steel: '#c9ced4', gold: '#d8b04a', palW: '#f2eee4', dome: '#d9a93a', palmLeaf: '#4f9a58', lampG: '#ffd77a', glassA: '#5f88b5', glassB: '#7da3c9',
    bldA: '#d8c7ad', bldB: '#c4ccd4', bldC: '#e6d9c3', yellowH: '#e3c27a', ped: '#bfb5a6', minar: '#efe6d4', mtn: '#a8a2a6', snowC: '#f4f5f7'});
  const {add, box, cyl, blob, tree, cloud} = Kc;
  cutFace(Kc, LAYERS, (k, x) => B[k](x), -60, 60, []);
  // земля: трава, справа от x=21 — песок (стык по одной линии, без наложения)
  ground(Kc, S, 'grass', -60, 21, -46, 1.2);
  { const nx = 33, nz = 38, P = [], I = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(21, 60, i / nx), z = lerp(0, -46, j / nz); P.push(x, S(x, z) + (j > 0 && i > 0 ? (hash3(i, j, 3) - 0.5) * 0.12 : 0), z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); add(g, 'sandG', 0, 0, 0, {cast: false}); }
  hills(Kc, 'hillMid', -45.5, -90, (x, z) => S(x, -46) - 0.3 + 6 * sm((-z - 46) / 30) * (0.55 + 0.45 * Math.sin(x * 0.06 + 0.8)) + vnoise(x * 0.12, 0, z * 0.12), 3);
  hills(Kc, 'hillFar', -86, -180, (x, z) => 4 + 16 * sm((-z - 86) / 60) * (0.55 + 0.45 * Math.sin(x * 0.04 + 2.5)) + 2 * vnoise(x * 0.06, 3, z * 0.06), 6);
  // горы за Душанбе (снежные шапки)
  for (const [x, z, h, r] of [[-48, -120, 30, 22], [-26, -135, 36, 26], [-62, -140, 28, 20]]) { add(new THREE.ConeGeometry(r, h, 7), 'mtn', x, h / 2 + 2, z, {cast: false}); add(new THREE.ConeGeometry(r * 0.34, h * 0.34, 7), 'snowC', x, h * 0.83 + 2.3, z, {cast: false}); }
  { const r = rnd(3); for (let i = 0; i < 22; i++) { const x = lerp(-56, 56, r()), y = lerp(-9, -1.8, r()), rr = 0.2 + r() * 0.35; add(blob(rr, i, 0.25, 1.3, 1.3, 0.8, 0.5), 'stone', x, y, 0.02, {cast: false, rot: [0, 0, r() * 3]}); } }
  // проспект с машинами
  box(120, 0.12, 3.2, 'asphalt', 0, 0.08, -1.8, {r: 0.02, cast: false}); for (let x = -58; x < 58; x += 2.4) box(1.1, 0.03, 0.14, 'white', x, 0.155, -1.8, {cast: false});
  const cars = []; for (let i = 0; i < 10; i++) { const c = new THREE.Group(); scene.add(c); box(0.9, 0.38, 0.5, ['red', 'white', 'blue', 'yellowCar', 'dark'][i % 5], 0, 0.33, 0, {parent: c, r: 0.08}); box(0.5, 0.26, 0.45, 'glassDark', -0.05, 0.6, 0, {parent: c, r: 0.06}); cars.push(c); }
  const winsMat = {emissive: 1, win: 1, ei: 0.7};
  // кварталы за площадями (не ближе к мачтам и особым постройкам)
  const FREE = [[-28, -15, 7], [33.5, -16, 5], [8, -40, 6]];
  { const r = rnd(21); let n = 0;
    for (let i = 0; i < 1500 && n < 46; i++) {
      const x = lerp(-56, 56, r()), z = lerp(-40, -4, r()), w = 1.8 + r() * 1.6, d = 1.8 + r() * 1.4, h = 1.2 + r() * 3.5;
      if (POLES.some((p) => Math.abs(p.x - x) < 6 + w / 2 && Math.abs(Z - z) < 6.5 + d / 2)) continue;
      if (FREE.some(([fx, fz, fr]) => Math.abs(fx - x) < fr + w / 2 && Math.abs(fz - z) < fr * 0.7 + d / 2)) continue;
      if (Math.abs(z + 1.8) < 1.7 + d / 2) continue;
      const y0 = S(x, z), sand = x > 21; box(w, h, d, sand ? 'palW' : ['bldA', 'bldB', 'bldC', 'yellowH'][n % 4], x, y0 + h / 2, z, {r: 0.05}); box(w + 0.1, 0.18, d + 0.1, 'stone', x, y0 + h + 0.05, z, {r: 0.03});
      const fl = Math.floor((h - 0.6) / 0.8), cols = Math.max(1, Math.floor((w - 0.4) / 0.6));
      for (let f = 0; f < fl; f++) for (let c = 0; c < cols; c++) if (hash3(n, f, c) > 0.25) box(0.32, 0.4, 0.06, 'glass', x - (cols - 1) * 0.3 + c * 0.6, y0 + 0.8 + f * 0.8, z + d / 2 + 0.03, {r: 0.01, cast: false, mat: winsMat});
      n++;
    } }
  { const r = rnd(31); for (let i = 0, n = 0; i < 300 && n < 30; i++) { const x = lerp(-56, 20, r()), z = lerp(-4.2, -0.6, r()); if (Math.abs(z + 1.8) < 1.9) continue; tree(x, S(x, z) - 0.03, z, 0.6 + r() * 0.3, 0.45 + r() * 0.2, n + 300); n++; } }
  // пальмы
  function palm(x, z, h, a) { const y = S(x, z) - 0.05, dx = Math.cos(a) * 0.4, dz = Math.sin(a) * 0.2;
    Kc.tube([[x, y, z], [x + dx * 0.3, y + h * 0.5, z + dz * 0.3], [x + dx, y + h, z + dz]], 0.1, 'trunk', {n: 10, rs: 6});
    for (let i = 0; i < 7; i++) { const b = i / 7 * Math.PI * 2 + a; const lf = box(1.5, 0.05, 0.4, 'palmLeaf', x + dx + Math.cos(b) * 0.7, y + h - 0.2, z + dz + Math.sin(b) * 0.7, {r: 0.02}); lf.rotation.set(0, -b, -0.45); } }

  // ── мачта + площадь + флаг
  const groups = {}, flags = {}, extra = [];
  const plaza = (x, z, r, role = 'concrete') => { cyl(r, r + 0.1, 0.16, role, x, S(x, z) + 0.06, z, {seg: 24, cast: false}); };
  const mkFlag = (kind, fw, fh) => {
    const geo = new THREE.PlaneGeometry(fw, fh, 24, 10); geo.translate(fw / 2 + 0.05, -fh / 2, 0);
    const base = geo.attributes.position.array.slice();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({map: flagTex(kind), side: THREE.DoubleSide, roughness: 0.9}));
    m.castShadow = true; scene.add(m);
    const ph = hash3(fw, fh, 7) * 6;
    const wave = (t, k) => { const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const x0 = base[i * 3], y0 = base[i * 3 + 1], u = x0 / fw;
        const w = Math.sin(u * 7.5 - t * 2.4 + ph) * 0.6 + Math.sin(u * 4.1 - t * 1.6 + ph * 1.7 + y0 * 0.6) * 0.4;
        p.setXYZ(i, x0 * k * (1 - 0.015 * u), y0 - 0.05 * fh * u * u, fw * 0.11 * u * w * (0.4 + 0.6 * k)); }
      p.needsUpdate = true; geo.computeVertexNormals(); };
    return {m, wave};
  };
  const pole = (x, z, h, rb, base = 0, key = null) => {
    const g = new THREE.Group(); g.position.set(x, S(x, z) + base, z); scene.add(g);
    cyl(rb * 0.42, rb, h, 'steel', 0, h / 2, 0, {parent: g, seg: 12, mat: {smooth: true, rough: 0.5, metal: 0.3}});
    add(new THREE.SphereGeometry(rb * 0.75, 12, 8), 'gold', 0, h + rb * 0.5, 0, {parent: g});
    cyl(rb * 1.5, rb * 1.7, 0.3, 'concrete', 0, 0.15, 0, {parent: g, seg: 12});
    if (key) groups[key] = g; return g;
  };
  for (const p of POLES) {
    plaza(p.x, p.z, p.key === 'b2' ? 3.6 : 3);
    pole(p.x, p.z, p.h, p.rb, p.base || 0, p.key);
    flags[p.key] = [{...mkFlag(p.fl, p.fw, p.fh), x: p.x, z: p.z + 0.02, top: S(p.x, p.z) + (p.base || 0) + p.h - 0.3, fh: p.fh}];
  }
  // 3. Петербург: ещё две мачты той же высоты
  const spbG = SPB.map((s) => { const g = pole(s.x, s.z, POLES[2].h, 0.2); plaza(s.x, s.z, 1.2); flags.b3.push({...mkFlag(s.fl, 3.6, 2.4), x: s.x, z: s.z + 0.02, top: S(s.x, s.z) + POLES[2].h - 0.3, fh: 2.4}); return g; });
  // 5. Душанбе: дворец Нации — белый, колоннада, золотой купол
  { const x = -28, z = -17, y = S(x, z); box(12, 2.4, 4, 'palW', x, y + 1.2, z, {r: 0.05}); box(12.4, 0.3, 4.4, 'stone', x, y + 2.5, z, {r: 0.04});
    for (let i = 0; i < 13; i++) cyl(0.13, 0.13, 2.2, 'palW', x - 4.8 + i * 0.8, y + 1.15, z + 2.25, {seg: 8});
    box(10.6, 0.25, 0.5, 'palW', x, y + 2.35, z + 2.25, {r: 0.03});
    cyl(1.3, 1.5, 1.2, 'palW', x, y + 3.2, z, {seg: 16}); add(new THREE.SphereGeometry(1.35, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 'dome', x, y + 3.8, z);
    cyl(0.05, 0.08, 0.8, 'gold', x, y + 5.5, z, {seg: 6});
    for (let i = 0; i < 12; i++) { const tx = x - 6 + i * 1.1, tz = z + 4.2; if (Math.abs(tx - x) < 1.5) continue; tree(tx, S(tx, tz) - 0.03, tz, 0.5, 0.4, 900 + i); } }
  // 4. Джидда: 13 фонарей кольцом, пальмы
  { const p = POLES[1]; for (let i = 0; i < 13; i++) { const a = i / 13 * Math.PI * 2, x = p.x + Math.cos(a) * 2.5, z = p.z + Math.sin(a) * 2.5, y = S(x, z) + 0.14;
      cyl(0.04, 0.05, 0.9, 'dark', x, y + 0.45, z, {seg: 6}); add(new THREE.SphereGeometry(0.11, 10, 8), 'lampG', x, y + 0.95, z, {mat: {emissive: true, win: true, ei: 0.8}}); }
    const r = rnd(41); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + 0.3, rr = 4 + r() * 1.5, x = p.x + Math.cos(a) * rr, z = p.z + Math.sin(a) * rr * 0.7; if (z > -3.6) continue; palm(x, z, 1.6 + r() * 0.6, r() * 6); }
    for (const x of [-18.5, -16.5, -11.5, -9.5]) palm(x, -3.9, 1.7, x); }
  // 3. Петербург: жёлтые дома с белыми наличниками, деревья парка
  { const r = rnd(51); for (let i = 0; i < 9; i++) { const x = -7 + (i % 3) * 7 + r(), z = -18 - Math.floor(i / 3) * 4.5; if (Math.abs(x) < 2.5 && z > -14) continue; const y = S(x, z), w = 4 + r(), h = 2 + r() * 0.8;
      box(w, h, 2.6, 'yellowH', x, y + h / 2, z, {r: 0.04}); box(w + 0.15, 0.2, 2.75, 'palW', x, y + h + 0.05, z, {r: 0.03});
      for (let f = 0; f < 2; f++) for (let c = 0; c < Math.floor(w / 0.8); c++) box(0.3, 0.45, 0.06, 'glass', x - w / 2 + 0.5 + c * 0.8, y + 0.7 + f * 0.85, z + 1.33, {r: 0.01, cast: false, mat: winsMat}); }
    for (let i = 0; i < 12; i++) { const x = lerp(-6, 6, r()), z = lerp(-13.5, -11, r()); tree(x, S(x, z) - 0.03, z, 0.6, 0.45, 950 + i); } }
  // 2. Баку: ступенчатый постамент, три «огненные» башни вдали
  { const p = POLES[3], y = S(p.x, p.z); for (let k = 0; k < 3; k++) cyl(2.2 - k * 0.55, 2.3 - k * 0.55, PED / 3, k % 2 ? 'ped' : 'concrete', p.x, y + PED / 6 + k * PED / 3, p.z, {seg: 20});
    const r = rnd(61); for (let i = 0; i < 8; i++) { const x = lerp(9, 19.5, r()), z = lerp(-14, -11, r()); tree(x, S(x, z) - 0.03, z, 0.55, 0.42, 980 + i); } }
  // 1. Каир: песок, пальмы, мечеть с куполом и двумя минаретами
  { const x = 33.5, z = -16, y = S(x, z); box(6, 1.8, 5, 'minar', x, y + 0.9, z, {r: 0.05}); cyl(1.6, 1.8, 0.6, 'minar', x, y + 2.1, z, {seg: 16});
    add(new THREE.SphereGeometry(1.65, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 'minar', x, y + 2.4, z); cyl(0.04, 0.06, 0.6, 'gold', x, y + 4.3, z, {seg: 6});
    for (const s of [-1, 1]) { const mx = x + s * 3.6; cyl(0.32, 0.38, 6, 'minar', mx, y + 3, z + 1.8, {seg: 8}); cyl(0.5, 0.5, 0.2, 'minar', mx, y + 4.6, z + 1.8, {seg: 8}); add(new THREE.ConeGeometry(0.34, 1.0, 8), 'dome', mx, y + 6.5, z + 1.8); }
    const r = rnd(71); for (let i = 0; i < 12; i++) { const px = lerp(22.5, 40, r()), pz = lerp(-12.5, -3.8, r()); if (Math.abs(px - 28) < 3.6 && Math.abs(pz - Z) < 3.6) continue; palm(px, pz, 1.5 + r() * 0.7, r() * 6); } }
  // ── жёлтые ленты высоты: слева от мачты
  const tapes = {};
  const mkTape = (key, x, z, yTop, h) => {
    const g = new THREE.PlaneGeometry(0.22, 1); g.translate(0, -0.5, 0);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: '#ffd23a'})); m.position.set(x - 1.6, yTop, z + 2.2); m.renderOrder = 6; scene.add(m);
    const cap = box(0.55, 0.12, 0.1, 'dark', m.position.x, yTop + 0.06, z + 2.2, {r: 0.02, cast: false});
    const lead = box(1.3, 0.06, 0.06, 'dark', x - 0.95, yTop, z + 2.2, {cast: false});
    tapes[key] = (p, hh = h) => { m.scale.y = Math.max(0.001, hh * p); m.visible = cap.visible = lead.visible = p > 0.005; };
  };
  for (const p of POLES) mkTape(p.key, p.x, p.z, S(p.x, p.z) + (p.base || 0) + p.h, p.h);
  // уровень Каира: тонкая тёмная черта от Каира к Баку
  const lvl = box(1, 0.07, 0.07, 'dark', 0, 0, 0, {cast: false}); const yC = S(28, Z) + POLES[4].h;
  const clouds = [cloud(sky, -20, 34, -60, 3.0, 51), cloud(sky, 12, 38, -70, 3.5, 52), cloud(sky, 34, 31, -56, 2.2, 53), cloud(sky, -40, 40, -80, 4.0, 54)];

  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    for (const p of POLES) { const v = q[p.key] ?? 0, gr = sm(v / 0.3), fr = sm((v - 0.3) / 0.3), tp = sm((v - 0.62) / 0.38);
      const gs = p.key === 'b3' ? [groups.b3, ...spbG] : [groups[p.key]];
      gs.forEach((g) => { g.visible = gr > 0.003; g.scale.set(1, Math.max(0.001, gr), 1); });
      flags[p.key].forEach((f, i) => { f.m.visible = fr > 0.002; if (!f.m.visible) return; const y0 = S(f.x, f.z) + (p.base || 0) + 0.6 + f.fh; f.m.position.set(f.x, lerp(y0, f.top, fr), f.z); f.wave(t + i * 1.3, lerp(0.3, 1, fr)); });
      if (p.key === 'b2') { const ex = sm(q.b2base ?? 0); tapes.b2(tp, p.h + PED * ex); } else tapes[p.key](tp); }
    const lv = sm(q.lvl ?? 0); lvl.visible = lv > 0.005; lvl.scale.x = Math.max(0.001, 16.5 * lv); lvl.position.set(28 - 16.5 * lv / 2, yC, Z + 0.3);
    cars.forEach((c, i) => { const dir = i % 2 ? -1 : 1, u = ((t * 0.035 + i * 0.13) % 1 + 1) % 1; c.position.set(dir * lerp(-58, 58, u), 0.08, -1.8 + dir * 0.75); c.rotation.y = dir > 0 ? 0 : Math.PI; });
  };
  animate({t: 0});
  return {animate, T, wins: Kc.wins, lamps: Kc.lamps};
}
