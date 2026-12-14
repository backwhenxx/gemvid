// @ts-nocheck
// Мир «Топ-5 самых больших градин» (15.12, «ШТА?!»): двор под грозовой тучей, низкое солнце из-под тучи. 1 ед. = 10 см.
// В центре — длинный садовый стол (x −16..16, верх TY), на него по очереди падают градины 5 → 1 (слева направо),
// рядом предметы для масштаба: грейпфрут (5), яблоко (4), волейбольный мяч (2), баскетбольный мяч (1); жёлтая рулетка у каждой.
// №2 раскалывается пополам — на срезе слои льда. Туча за двором: петля-стрелка «вверх-вниз», градина растёт на петле, стрелка восходящего ветра.
// №1 тает (лужа), потом падает новая — петля ролика.
// q: t, f5..f1 (падение 0..1: 0–0.7 полёт, 0.7–1 удар, крошка), ice (мелкий град 0..1), tape5..tape1 (рулетки), ball2/ball1 (мяч прикатился),
//    split (раскол №2), mech (петля в туче 0..1), lp (оборотов по петле), grow (рост градины на петле 0..1), up (стрелка ветра вверх 0..1),
//    melt (№1 тает 0..1), re (новая №1 падает 0..1)
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, house} from '../kit';

export const NEAR = 0.3;
const TY = 7.5; // верх столешницы
const XS = {5: -12, 4: -6, 3: 0, 2: 6, 1: 12};
const RS = {5: 0.8, 4: 0.89, 3: 0.95, 2: 1.0, 1: 1.185};
const SY = 0.86; // градины чуть сплюснуты
export function S(x, z) {
  const d = Math.hypot(x, z + 20), f = sm((d - 70) / 120);
  return f * (2.5 * vnoise(x * 0.015, 1, z * 0.015) + 1.2 * vnoise(x * 0.05, 2, z * 0.05)) + sm((-z - 230) / 90) * 30 * (0.55 + 0.45 * Math.sin(x * 0.012 + 1));
}
const top = (k) => [XS[k], TY + RS[k] * 2 * SY + 0.2, 0];
export const T = {
  s5: top(5), s4: top(4), s3: top(3), s2: top(2), s1: top(1),
  b5: [XS[5] - 0.4, TY + 1.0, -2.7], b4: [XS[4] - 0.3, TY + 0.6, -2.5], b2: [XS[2] + 0.4, TY + 1.6, -3.0], b1: [XS[1] + 0.3, TY + 2.0, -3.1],
  tp5: [XS[5], TY + 0.1, 2.6], tp4: [XS[4], TY + 0.1, 2.6], tp3: [XS[3], TY + 0.1, 2.6], tp2: [XS[2], TY + 0.1, 2.6], tp1: [XS[1], TY + 0.1, 2.6],
  cut: [XS[2] - 1.6, TY + 1.2, 0.6], cutR: [XS[2] + 1.6, TY + 1.2, 0.6], crack: [XS[4] + 1.2, TY + 0.05, 1.0], puddle: [XS[1] + 1.4, TY + 0.05, 1.2],
  loop: [48, 188, -200], loopT: [24, 234, -200], upA: [-40, 200, -200], hailL: [24, 142, -200], house: [-80, 40, -170], table: [-14, TY, 4],
};
// облёты: hook — вокруг №1, mid — вокруг №2, fin — обратно к началу хука (петля)
export const ORBITS = {
  hook: {c: [XS[1], TY + 1.1, 0], r: [13, 8.5], h: [5, 2.6], a: [-75, 35], fov: 40},
  mid: {c: [XS[2], TY + 1.1, 0], r: [11, 9], h: [6, 3.2], a: [70, -20], fov: 40},
  fin: {c: [XS[1], TY + 1.1, 0], r: [8.5, 13], h: [2.6, 5], a: [35, -75], fov: 40},
};
const oEnd = (o) => { const a = o.a[1] * Math.PI / 180; return {pos: [o.c[0] + o.r[1] * Math.sin(a), o.c[1] + o.h[1], o.c[2] + o.r[1] * Math.cos(a)], look: [...o.c], fov: o.fov}; };
const st = (k, dx = 2.2, d = 10.5, h = 4.2) => ({pos: [XS[k] + dx, TY + h, d], look: [XS[k] - 0.4, TY + 1.0, -0.8], fov: 40});
export const CAMS = {
  hookEnd: oEnd(ORBITS.hook), midEnd: oEnd(ORBITS.mid),
  wide: {pos: [24, 12.5, 15], look: [5, 7.8, -1], fov: 42},
  wide2: {pos: [16, 12, 15], look: [-8, 7.8, -1.5], fov: 42},
  st5: st(5), st4: st(4, 1.8, 10, 3.6), st3: st(3, 2.0), st2: st(2, 2.2, 11, 4.6), st1: st(1, 2.6, 11.5, 4.4),
  cut: {pos: [XS[2] + 0.3, TY + 3.6, 9.5], look: [XS[2], TY + 1.0, 0], fov: 40},
  cutC: {pos: [XS[2] + 0.2, TY + 2.8, 8.4], look: [XS[2], TY + 1.1, 0], fov: 40},
  sky: {pos: [4, 26, 55], look: [2, 178, -200], fov: 42},
  sky2: {pos: [2, 24, 60], look: [-4, 170, -200], fov: 42},
  melt: {pos: [XS[1] + 1.8, TY + 4.6, 9.5], look: [XS[1] + 0.2, TY + 0.6, -0.4], fov: 40},
  cover: {pos: [XS[1] - 3.2, TY + 3.0, 9.5], look: [XS[1] - 0.6, TY + 1.4, -0.8], fov: 40},
};
const arrowGeo = (len, w) => { const s = new THREE.Shape(), hw = w / 2, hl = w * 1.1; s.moveTo(0, -hw * 0.45); s.lineTo(len - hl, -hw * 0.45); s.lineTo(len - hl, -hw); s.lineTo(len, 0); s.lineTo(len - hl, hw); s.lineTo(len - hl, hw * 0.45); s.lineTo(0, hw * 0.45); s.closePath(); return new THREE.ShapeGeometry(s); };

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 160; scene.fog.far = 640; }
  const K = makeKit(scene, {hail: '#e4eef4', hailS: '#cfdfe9', table: '#b98a5c', tableD: '#8c6440', crackC: '#4a3524', grapeF: '#f2b25a', apple: '#c8402e', stem: '#5a4030',
    vb1: '#f4f1e8', ball: '#e2783a', seam: '#2c2622', tapeY: '#ffd23a', dark: '#33302c', stormA: '#8a939d', stormB: '#a8b0b8', stormC: '#c6ccd1', arrowY: '#ffe08a', upA: '#ffcf5a',
    puddle: '#7fb4d8', lawn: '#7fa65a', post: '#8a6a4c', carBody: '#3f7fae'});
  const {add, box, cyl, blob, M} = K;

  // ── газон (цвет вершин), дальние холмы
  { const X0 = -420, X1 = 420, Z0 = 140, Z1 = -380, s = 4, nx = (X1 - X0) / s, nz = (Z0 - Z1) / s, P = [], C = [], I = [], c = new THREE.Color();
    const g1 = new THREE.Color('#7fa65a'), g2 = new THREE.Color('#6a9450'), hl = new THREE.Color('#8aa070');
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X0 + i * s, z = Z0 - j * s, y = S(x, z); P.push(x, y, z);
      c.copy(g1).lerp(g2, vnoise(x * 0.03, 4, z * 0.03)).lerp(hl, sm((-z - 200) / 120)); C.push(c.r, c.g, c.b); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, cc = a + nx + 1, d = cc + 1; I.push(a, b, cc, b, d, cc); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1})); m.receiveShadow = true; scene.add(m); }

  // ── садовый стол: 6 досок со щелями, царги, ножки-козлы
  { const W = 32, D = 10, n = 6, pw = (D - (n - 1) * 0.14) / n;
    for (let i = 0; i < n; i++) { const z = -D / 2 + pw / 2 + i * (pw + 0.14); box(W, 0.45, pw, i % 2 ? 'table' : 'tableD', 0, TY - 0.225, z, {r: 0.06}); }
    for (const z of [-3.9, 3.9]) box(W - 3, 0.9, 0.5, 'tableD', 0, TY - 0.95, z, {r: 0.05});
    for (const x of [-13, 13]) { box(0.6, 0.9, D - 1.5, 'tableD', x, TY - 0.95, 0, {r: 0.05});
      for (const z of [-3.6, 3.6]) for (const s of [-1, 1]) { const m = box(0.7, TY + 0.3, 0.7, 'tableD', x + s * 1.6, (TY - 1.4) / 2, z, {r: 0.06}); m.rotation.z = s * 0.2; } } }

  // ── градины: ком + бугры
  const hailMat = {rough: 0.32, metal: 0.04, emissive: true, ei: 0.1};
  const mkHail = (k, seed) => { const g = new THREE.Group(); scene.add(g); const r = RS[k];
    add(blob(r, seed, 0.16, 1.6, 1, SY, 1, 2), 'hail', 0, 0, 0, {parent: g, mat: hailMat});
    const rr = rnd(seed); for (let i = 0; i < 9; i++) { const u = rr() * 2 - 1, a = rr() * 6.28, s = Math.sqrt(1 - u * u);
      add(blob(r * (0.18 + rr() * 0.14), seed + i * 3, 0.25, 1.5, 1, 0.8, 1, 1), 'hailS', s * Math.cos(a) * r * 0.9, u * r * SY * 0.9, s * Math.sin(a) * r * 0.9, {parent: g, mat: hailMat}); }
    return g; };
  const H = {}; for (const k of [5, 4, 3, 1]) H[k] = mkHail(k, 10 + k * 7);
  // №2 — две половины со слоями на срезе
  const ringTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d');
    const R = [[1.0, '#eef3f6'], [0.9, '#b9d4e6'], [0.8, '#f4f7f9'], [0.68, '#a9c9de'], [0.58, '#f1f5f8'], [0.46, '#b4d0e3'], [0.35, '#f6f8fa'], [0.22, '#c2d7e6'], [0.1, '#e8eef2']];
    for (const [f, col] of R) { c.beginPath(); c.fillStyle = col; for (let i = 0; i <= 64; i++) { const a = i / 64 * 6.283, w = 1 + 0.05 * Math.sin(a * 3 + f * 9) + 0.03 * Math.sin(a * 7 + f * 4); const x = 128 + Math.cos(a) * 124 * f * w, y = 128 + Math.sin(a) * 124 * f * w; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.fill(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const halves = [];
  { const r = RS[2]; for (const s of [-1, 1]) { const piv = new THREE.Group(); scene.add(piv); const inner = new THREE.Group(); piv.add(inner); inner.rotation.z = -s * Math.PI / 2;
      const g = new THREE.SphereGeometry(r, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2); const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + 0.1 * (vnoise(x * 2 + 5, y * 2, z * 2) - 0.5) * 2 * sm(y / (r * 0.25)); p.setXYZ(i, x * k, y * k, z * k); }
      g.computeVertexNormals(); add(g, 'hail', 0, 0, 0, {parent: inner, mat: hailMat});
      const cap = new THREE.Mesh(new THREE.CircleGeometry(r * 0.985, 40), new THREE.MeshStandardMaterial({map: ringTex, roughness: 0.4, emissive: '#ffffff', emissiveIntensity: 0.05})); cap.rotation.x = Math.PI / 2; cap.position.y = 0.005; inner.add(cap);
      const rr = rnd(70 + s); for (let i = 0; i < 4; i++) { const a = rr() * 6.28; add(blob(r * 0.2, 80 + i + s, 0.25, 1.5, 1, 0.8, 1, 1), 'hailS', Math.cos(a) * r * 0.7, r * (0.45 + rr() * 0.3), Math.sin(a) * r * 0.7, {parent: inner, mat: hailMat}); }
      halves.push({piv, s}); } }
  // осколки-крошка у каждой градины
  const chips = {}; for (const k of [5, 4, 3, 2, 1]) { const rr = rnd(200 + k); chips[k] = [];
    for (let i = 0; i < 7; i++) chips[k].push({m: add(blob(0.1 + rr() * 0.1, 300 + k * 10 + i, 0.3, 1.5, 1, 0.7, 1, 0), 'hail', 0, 0, 0, {cast: false, mat: hailMat}), a: rr() * 6.28, d: 1.6 + rr() * 1.6}); }
  // трещины в доске под №4 и №1
  const cracks = {}; for (const k of [4, 1]) { const g = new THREE.Group(); g.position.set(XS[k], TY + 0.025, 0.3); scene.add(g); const rr = rnd(400 + k);
    for (let i = 0; i < 5; i++) { const a = rr() * 6.28, L = 1.2 + rr() * 1.4; const m = box(L, 0.03, 0.07, 'crackC', Math.cos(a) * (RS[k] * 0.7 + L / 2), 0, Math.sin(a) * (RS[k] * 0.5 + L / 2), {parent: g, r: 0.01, cast: false}); m.rotation.y = -a; }
    cracks[k] = g; }
  // след падения — полупрозрачный конус над градиной
  const trails = {}; for (const k of [5, 4, 3, 2, 1]) { const m = new THREE.Mesh(new THREE.ConeGeometry(RS[k] * 0.8, 1, 10, 1, true), new THREE.MeshBasicMaterial({color: '#f4f8fb', transparent: true, opacity: 0.28, depthWrite: false}));
    m.geometry.translate(0, 0.5, 0); m.renderOrder = 4; scene.add(m); trails[k] = m; }

  // ── предметы для масштаба
  { const y = (r) => TY + r + 0.02;
    add(blob(0.62, 501, 0.05, 1.2, 1, 0.94, 1, 2), 'grapeF', XS[5] - 0.4, y(0.6), -2.7); add(new THREE.SphereGeometry(0.1, 8, 6), 'stem', XS[5] - 0.4, y(0.6) + 0.58, -2.7);
    add(blob(0.42, 502, 0.05, 1.2, 1, 0.9, 1, 2), 'apple', XS[4] - 0.3, y(0.38), -2.5); cyl(0.03, 0.03, 0.25, 'stem', XS[4] - 0.3, y(0.38) + 0.45, -2.5, {seg: 5, rot: [0, 0, 0.3]});
    add(blob(0.18, 503, 0.1, 1.2, 1.6, 0.3, 0.8, 1), 'lawn', XS[4] - 0.15, y(0.38) + 0.52, -2.5, {cast: false}); }
  const ballTex = (kind) => { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const c = cv.getContext('2d');
    if (kind === 'b') { c.fillStyle = '#e2783a'; c.fillRect(0, 0, 512, 256); c.strokeStyle = '#2c2622'; c.lineWidth = 7; c.beginPath(); c.moveTo(0, 128); c.lineTo(512, 128); for (const x of [0, 128, 256, 384, 512]) { c.moveTo(x, 0); c.lineTo(x, 256); } c.stroke();
      c.beginPath(); for (const x0 of [64, 320]) { c.moveTo(x0 - 40, 0); c.bezierCurveTo(x0 + 60, 80, x0 + 60, 176, x0 - 40, 256); } c.stroke(); }
    else { const cols = ['#f4f1e8', '#ffd23a', '#3f6fc4']; for (let i = 0; i < 6; i++) { c.fillStyle = cols[i % 3]; c.beginPath(); c.moveTo(i * 512 / 6, 0); c.bezierCurveTo(i * 512 / 6 + 60, 90, i * 512 / 6 - 20, 170, i * 512 / 6 + 40, 256); c.lineTo((i + 1) * 512 / 6 + 40, 256); c.bezierCurveTo((i + 1) * 512 / 6 - 20, 170, (i + 1) * 512 / 6 + 60, 90, (i + 1) * 512 / 6, 0); c.closePath(); c.fill(); } c.strokeStyle = '#8a8478'; c.lineWidth = 3; c.stroke(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const mkBall = (r, kind) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 18), new THREE.MeshStandardMaterial({map: ballTex(kind), roughness: 0.7})); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  const ball2 = mkBall(1.05, 'v'), ball1 = mkBall(1.2, 'b');

  // рулетки
  const tapes = {}; for (const k of [5, 4, 3, 2, 1]) { const L = RS[k] * 2, x0 = XS[k] - RS[k], z = 2.6, y = TY + 0.06;
    const g = new THREE.BoxGeometry(1, 0.06, 0.32); g.translate(0.5, 0, 0); const m = new THREE.Mesh(g, M('tapeY', {emissive: true, ei: 0.25})); m.position.set(x0, y, z); m.renderOrder = 3; scene.add(m);
    for (let i = 1; i < 10; i++) { const tk = box(0.025, 0.02, i % 5 ? 0.12 : 0.22, 'dark', x0 + L * i / 10, y + 0.04, z - 0.07, {r: 0.005, cast: false}); tk.userData.f = i / 10; m.userData[i] = tk; }
    const e0 = box(0.08, 0.4, 0.4, 'dark', x0, y + 0.15, z, {cast: false}), e1 = box(0.08, 0.4, 0.4, 'dark', x0 + L, y + 0.15, z, {cast: false});
    const box0 = box(0.7, 0.55, 0.6, 'red', x0 - 0.45, y + 0.25, z, {r: 0.1});
    tapes[k] = (p) => { m.scale.x = Math.max(0.001, L * p); m.visible = e0.visible = p > 0.005; e1.visible = p > 0.98; box0.visible = p > 0.005; for (let i = 1; i < 10; i++) m.userData[i].visible = p > i / 10; }; }
  // лужа под №1
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(1, 36), new THREE.MeshStandardMaterial({color: '#8fbfe0', roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.75, depthWrite: false}));
  puddle.rotation.x = -Math.PI / 2; puddle.position.set(XS[1], TY + 0.04, 0.2); puddle.renderOrder = 3; puddle.scale.set(1, 0.8, 1); scene.add(puddle);

  // ── мелкий град на столе и газоне
  const pel = []; { const rr = rnd(900); for (let i = 0; i < 70; i++) { let x, z, y;
      if (i < 34) { x = lerp(-15.5, 15.5, rr()); z = lerp(-4.6, 4.6, rr()); if (Object.values(XS).some((xx) => Math.abs(xx - x) < 2.2 && Math.abs(z) < 3.2)) { i--; continue; } y = TY; }
      else { x = lerp(-34, 34, rr()); z = lerp(-26, 22, rr()); if (Math.abs(x) < 17 && Math.abs(z) < 6) { i--; continue; } y = S(x, z); }
      const r = 0.12 + rr() * 0.16; pel.push({m: add(blob(r, 1000 + i, 0.2, 1.5, 1, 0.8, 1, 0), 'hail', x, y + r * 0.8, z, {cast: false, mat: hailMat}), y: y + r * 0.8, th: rr() * 0.85}); } }

  // ── двор: дом, забор, деревья, машина
  { const hg = new THREE.Group(); hg.position.set(-80, S(-80, -170), -170); hg.scale.setScalar(10); scene.add(hg); house(K, 0, -3, 3, {parent: hg});
    const hg2 = new THREE.Group(); hg2.position.set(70, S(70, -210), -215); hg2.scale.setScalar(10); hg2.rotation.y = -0.3; scene.add(hg2); house(K, 0, -3, 3, {parent: hg2, wall: 'stone'});
    for (let x = -160; x <= 160; x += 12) { const y = S(x, -80); box(0.9, 11, 0.9, 'post', x, y + 5.3, -80, {r: 0.1}); }
    for (const h of [3.5, 8]) box(320, 0.8, 0.4, 'post', 0, h, -79.4, {r: 0.1, cast: false});
    const rr = rnd(31); for (const [tx, tz, s] of [[-45, -60, 1.1], [40, -95, 1.3], [-120, -110, 1.2], [110, -140, 1.0], [-30, -150, 1.4], [150, -60, 1.2], [-150, -40, 1.0]]) { const t = K.tree(0, 0, 0, 3.2 * s, 1.4 * s, 700 + tx); t.g.scale.setScalar(10); t.g.position.set(tx, S(tx, tz), tz); t.g.rotation.y = rr() * 6; }
    const car = new THREE.Group(); car.position.set(48, S(48, -32), -32); car.rotation.y = 0.5; car.scale.setScalar(10); scene.add(car);
    box(3.9, 0.6, 1.72, 'carBody', 0, 0.66, 0, {parent: car, r: 0.16}); box(2.1, 0.55, 1.56, 'carBody', -0.25, 1.19, 0, {parent: car, r: 0.16});
    for (const s of [-1, 1]) box(1.8, 0.4, 0.04, 'glassDark', -0.25, 1.21, s * 0.785, {parent: car, r: 0.02, cast: false});
    box(0.04, 0.38, 1.4, 'glassDark', 0.82, 1.21, 0, {parent: car, r: 0.02, cast: false, rot: [0, 0, 0.5]});
    for (const wx of [-1.25, 1.25]) for (const s of [-1, 1]) cyl(0.34, 0.34, 0.24, 'tyre', wx, 0.36, s * 0.78, {parent: car, seg: 12, rot: [Math.PI / 2, 0, 0]}); }

  // ── грозовая туча (наковальня) и механизм роста
  { const rr = rnd(55); const puff = (x, y, z, r, role) => add(blob(r, 600 + x + y, 0.1, 1.1, 1.25, 0.72, 1, 2), role, x, y, z, {cast: false, recv: false, mat: {smooth: true, emissive: true, ei: 0.42}});
    for (let i = 0; i < 14; i++) { const a = rr(); puff(lerp(-150, 150, a), 240 + rr() * 30, -265 - rr() * 40, 46 + rr() * 20, i % 3 ? 'stormB' : 'stormC'); } // наковальня
    for (let i = 0; i < 10; i++) puff(lerp(-70, 70, rr()), lerp(120, 230, rr()), -270 - rr() * 30, 40 + rr() * 16, i % 2 ? 'stormB' : 'stormC'); // башня
    for (let i = 0; i < 10; i++) puff(lerp(-240, 240, rr()), 95 + rr() * 25, lerp(-290, -330, rr()), 44 + rr() * 18, 'stormA'); // низ
    for (let i = 0; i < 10; i++) puff(lerp(-200, 200, rr()), 150 + rr() * 40, lerp(-120, -60, rr()) - 160, 22 + rr() * 10, 'stormC'); }
  const mech = new THREE.Group(); scene.add(mech);
  const LC = new THREE.Vector3(24, 188, -200), LR = [24, 46];
  const loopPt = (u) => new THREE.Vector3(LC.x + LR[0] * Math.sin(u * 6.283), LC.y - LR[1] * Math.cos(u * 6.283), LC.z);
  { const pts = []; for (let i = 0; i <= 80; i++) pts.push(loopPt(0.04 + i / 80 * 0.9)); const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 2.4, 8);
    add(tg, 'arrowY', 0, 0, 0, {parent: mech, cast: false, recv: false, mat: {emissive: true, ei: 0.55}});
    for (const u of [0.3, 0.8]) { const p = loopPt(u), d = loopPt(u + 0.01).sub(p).normalize(); const cn = add(new THREE.ConeGeometry(5.5, 10, 8), 'arrowY', p.x, p.y, p.z, {parent: mech, cast: false, mat: {emissive: true, ei: 0.55}}); cn.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); } }
  const upArrow = add(arrowGeo(110, 18), 'upA', -40, 120, -199, {cast: false, recv: false, mat: {emissive: true, ei: 0.6, side: THREE.DoubleSide}}); upArrow.rotation.z = Math.PI / 2;
  const loopHail = new THREE.Group(); mech.add(loopHail); add(blob(4.5, 77, 0.14, 1.6, 1, 0.9, 1, 1), 'hail', 0, 0, 0, {parent: loopHail, mat: {emissive: true, ei: 0.35}});
  const shells = []; for (let i = 0; i < 4; i++) { const m = add(new THREE.SphereGeometry(5 + i * 1.6, 14, 10), i % 2 ? 'hailS' : 'hail', 0, 0, 0, {parent: loopHail, cast: false, mat: {emissive: true, ei: 0.3}}); shells.push(m); }

  // ── анимация
  const fallPos = (k, f) => { const rest = TY + RS[k] * SY + 0.02; const u = Math.min(1, f / 0.7);
    let y = rest + 80 * (1 - u * u); if (f > 0.7) { const b = (f - 0.7) / 0.3; y = rest + 0.6 * Math.sin(Math.PI * Math.min(1, b * 1.6)) * (1 - b); } return y; };
  const animate = (q) => {
    const t = q.t ?? 0;
    for (const k of [5, 4, 3, 2, 1]) {
      let f = q['f' + k] ?? 0; let sc = 1;
      if (k === 1) { const mt = q.melt ?? 0; if (q.re !== undefined && q.re > 0) f = q.re; else sc = 1 - 0.88 * sm(mt);
        puddle.visible = (q.melt ?? 0) > 0.01 || (q.re ?? 0) > 0; const pm = q.re > 0 ? 1 : sm(q.melt ?? 0); puddle.scale.set(0.3 + 2.0 * pm, 0.3 + 1.6 * pm, 1); }
      const y = fallPos(k, f), vis = f > 0.001, fl = f < 0.7;
      const spin = fl ? (1 - f / 0.7) * 3 : 0;
      if (k === 2) { const sp = sm(q.split ?? 0); halves.forEach(({piv, s}) => { piv.visible = vis; piv.position.set(XS[2] + s * 1.3 * sp, y + RS[2] * (1 - SY), 0); piv.rotation.set(spin * 0.3, (s < 0 ? -1 : 1) * 1.45 * sp + spin, 0); }); }
      else { const g = H[k]; g.visible = vis && sc > 0.02; g.position.set(XS[k], (y - TY) * (k === 1 ? sc : 1) + TY + (k === 1 ? 0 : 0), 0); g.scale.set(sc, sc * (k === 1 ? 0.85 + 0.15 * sc : 1), sc); g.rotation.set(spin * 0.4, spin + k, spin * 0.2); }
      const tr = trails[k]; tr.visible = vis && fl && f > 0.05; tr.position.set(XS[k], y + RS[k] * 0.3, 0); tr.scale.set(1, 6 + 20 * (f / 0.7), 1);
      const cp = sm((f - 0.7) / 0.25); chips[k].forEach((c) => { c.m.visible = f > 0.7; c.m.position.set(XS[k] + Math.cos(c.a) * (RS[k] * 0.8 + c.d * cp), TY + 0.08 + 1.4 * Math.sin(Math.PI * cp) * 0.6, Math.sin(c.a) * (RS[k] * 0.8 + c.d * cp) * 0.8); });
      if (cracks[k]) cracks[k].visible = f > 0.72;
      tapes[k](sm(q['tape' + k] ?? 0));
    }
    { const b = sm(q.ball2 ?? 0); ball2.position.set(XS[2] + 0.4 + 9 * (1 - b), TY + 1.07, -3.0); ball2.rotation.set(0, 0, 9 * (1 - b) / 1.05); ball2.visible = b > 0.001; }
    { const b = sm(q.ball1 ?? 0); ball1.position.set(XS[1] + 0.3 + 9 * (1 - b), TY + 1.22, -3.1); ball1.rotation.set(0, 0, 9 * (1 - b) / 1.2); ball1.visible = b > 0.001; }
    { const ic = q.ice ?? 0; pel.forEach((p) => { const u = (ic - p.th) / 0.15; p.m.visible = u > 0; p.m.position.y = p.y + (u < 1 ? 60 * (1 - u) * (1 - u) : 0); }); }
    { const m = sm(q.mech ?? 0); mech.visible = m > 0.01; mech.scale.setScalar(1); mech.children.forEach((c) => { if (c !== loopHail) c.visible = m > 0.01; });
      mech.traverse((o) => { if (o.material && o !== mech) { o.material.transparent = true; o.material.opacity = m; } });
      const u = (q.lp ?? 0) % 1; loopHail.position.copy(loopPt(u)); const gr = sm(q.grow ?? 0); shells.forEach((s, i) => { s.visible = m > 0.01 && gr > (i + 0.5) / 4.5; });
      const up = sm(q.up ?? 0); upArrow.visible = up > 0.01; upArrow.scale.set(Math.max(0.01, up), 1, 1); }
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
