// @ts-nocheck
// Мир «Аварийный съезд для фур» (05.12, «Хм, интересно!»): перевал в Калифорнии на закате (1 ед. = 1 м).
// Шоссе спускается по +x (уклон 7,5 % при x < −25), справа от него (ближе к камере, +z) — съезд: полоса уходит к срезу z=0,
// где начинается гравийная ловушка x 0..BL (глубина 0,15 → 1 м), за ней — служебная дорога с бетонными якорями.
// Срез z=0 по ловушке: круглые камни (InstancedMesh) → щебень (crush) → стеклянные шарики (glass). Фура (тягач + полуприцеп)
// едет по глобальному расписанию; в ловушке колёса тонут, летит гравий, за ней колеи. Эвакуатор приезжает по служебной дороге.
// Структура как snegpushka.ts. q: t, hot (тормоза светятся), crush, glass, ruler, cable, spin, beacon.
import * as THREE from 'three';
import {makeKit, cutFace, hills, ground, rnd, sm, lerp, vnoise} from '../kit';

export const NEAR = 0.3;
const BL = 160; // длина ловушки
const S0 = (x) => 0.075 * (Math.sqrt((x + 25) ** 2 + 64) - (x + 25)) / 2; // спуск
const D = (x) => 0.15 + 0.85 * sm(x / 30); // глубина гравия
const zc = (X) => -11 + 8.9 * sm((X + 45) / 45); // ось фуры
const zw = (X) => -11 + 5 * sm((X + 40) / 40); // ось эвакуатора (служебная дорога z=-6)
const herm = (k, t) => { if (t <= k[0][0]) return k[0][1] + k[0][2] * (t - k[0][0]); for (let i = 0; i < k.length - 1; i++) { const [t0, x0, v0] = k[i], [t1, x1, v1] = k[i + 1]; if (t <= t1) { const T = t1 - t0, u = (t - t0) / T, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * x0 + (u3 - 2 * u2 + u) * T * v0 + (-2 * u3 + 3 * u2) * x1 + (u3 - u2) * T * v1; } } const L = k[k.length - 1]; return L[1] + L[2] * (t - L[0]); };
const TS = [[0, -170, 12], [10.6, -45, 11], [16, 0, 9], [21, 30, 3.5], [27.6, 42, 1.5], [31.6, 47, 0.8], [36, 50, 0], [48.6, 50, 0], [51, 53, 0]];
export const truckX = (t) => herm(TS, t);
const wreckX = (t) => (t < 40 ? 21.75 + 13 * (t - 40) : t < 46.5 ? 64 - (46.5 - t) ** 2 : 64);
const pull = (t) => sm((t - 48.6) / 2.4);
// высота опоры колеса: дорога или гравий с проседанием
const sinkAt = (x, t, mul = 1) => (x > 0 ? 0.5 * sm((x - 1) / 35) * mul * (1 - 0.55 * pull(t)) : 0);
const hy = (x, t, mul) => lerp(S0(x) + 0.06, 0.03, sm((x + 2) / 4)) - sinkAt(x, t, mul);

const COL = {grass: '#c9a865', dry2: '#b8935a', soil: '#7a5a48', clay: '#c58a5c', rock: '#94786a', gravel: '#b8ad98', fabric: '#3f4a5a',
  asphalt: '#4f535e', line: '#f4f0e6', lineY: '#f0c040', cab: '#b8352c', trailer: '#ece6da', stripe: '#2f6fb0', chrome: '#d9dde2', tyre: '#2b2d33',
  glassDark: '#2e3b52', smoke: '#e9e4dc', wreck: '#e8a62e', bush: '#6f7d45', leaf: '#7d8f4a', leaf2: '#98a65a', hillMid: '#c9a46c', hillFar: '#a9a2c2',
  concrete: '#cfc8bc', rut: '#857b6a', serv: '#a89878', barrier: '#d8d2c6', rulerC: '#f0c040', car1: '#3f8fc4', car2: '#e8e2d6', car3: '#4c5a3c', car4: '#c97a3a'};

// точки для подписей (функции — едут вместе с фурой)
const tp = (X, t) => [X, hy(X, t), zc(X)];
export const T = {
  truck: (t) => { const X = truckX(t); const p = tp(X - 2.5, t); return [p[0], p[1] + 3.6, p[2] + 0.4]; },
  wheel: (t) => { const X = truckX(t); const p = tp(X - 17, t); return [p[0], p[1] + 0.55, p[2] + 1.35]; },
  axle: (t) => { const X = truckX(t); const p = tp(X - 4.6, t); return [p[0], p[1] + 0.52, p[2] + 1.35]; },
  ramp: [30, 0.1, -2.2], sign: [-14, 4.2, -7.6], depth: [24.3, -0.45, 0.15], peb: [27, -0.35, 0.1],
  wreck: (t) => { const X = wreckX(t); return [X - 3, 3.3, zw(X)]; }, anchor: [68, 0.6, -8.1], cable: [53.5, 2.0, -4.2],
};

const follow = (f) => (t) => { const X = truckX(t); return f(X, hy(X, t), zc(X)); };
export const CAMS = {
  hook: follow((X, y, z) => ({pos: [X + 9, y + 1.9, z + 8.5], look: [X - 5, y + 2.1, z], fov: 40})),
  wheel: follow((X, y, z) => ({pos: [X - 11.3, y + 1.7, z + 7.2], look: [X - 16, y + 0.8, z + 0.8], fov: 40})),
  ramp: follow((X, y, z) => ({pos: [X - 3, y + 11, 22], look: [X + 4, 0, -24], fov: 40})),
  top: follow((X, y, z) => ({pos: [X - 16, 15, 12], look: [X + 8, 0, -6], fov: 40})),
  sect: follow((X, y, z) => ({pos: [X - 9, 2.8, 13], look: [X - 9, 1.0, 0], fov: 40})),
  macro: {pos: [27, 0.05, 2.6], look: [27, -0.38, 0], fov: 40},
  macro2: {pos: [35.5, 0.7, 6.4], look: [35.5, -0.05, 0], fov: 40},
  sink: follow((X, y, z) => ({pos: [X - 2.5, 1.4, 8.5], look: [X - 4.5, 0.15, -0.5], fov: 40})),
  slow: follow((X, y, z) => ({pos: [X + 10, 2.6, 10], look: [X - 6, 0.6, -2], fov: 40})),
  stop: {pos: [64, 6.5, 17], look: [43, 0.9, -3], fov: 40},
  glass: {pos: [46.5, -0.25, 2.7], look: [46.5, -0.5, 0], fov: 40},
  glass2: {pos: [46.5, 0.9, 8.5], look: [45.5, 0.0, -0.5], fov: 40},
  out: {pos: [49.5, 1.2, 7.5], look: [45.5, 0.35, -1.2], fov: 40},
  tow: {pos: [76, 9.5, 15], look: [56, 0.8, -4.5], fov: 40},
  end: {pos: [76, 26, 40], look: [38, 0, -30], fov: 40},
  cover: follow((X, y, z) => ({pos: [X + 11, y + 2.6, z + 9.5], look: [X - 4, y + 2.3, z], fov: 40})),
};

function hills2(K, role, z0, z1, hf, step) {
  const nx = Math.round(640 / step), nz = Math.round((z0 - z1) / step), P = [], I = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(-320, 320, i / nx), z = lerp(z0, z1, j / nz); P.push(x, hf(x, z), z); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  K.add(g, role, 0, 0, 0, {cast: false, recv: false});
}

export function build(scene, sky) {
  const K = makeKit(scene, COL);
  const {add, box, cyl, blob, cloud, tree} = K;
  // ── «мощёные» зоны: дорога, съезд, служебка, ловушка — земля под ними на 12 см ниже
  const paved = (x, z) => {
    let d = Math.max(-22.3 - z, z + 8.4); // шоссе
    d = Math.min(d, Math.abs(z - zc(x)) - 2.6 + (x > -50 && x < 2 ? 0 : 99));
    if (x > -3 && x < BL + 4) d = Math.min(d, Math.max(-7.6 - z, z + 4.3), Math.max(-z - 4.5, z));
    return d;
  };
  const S = (x, z) => { const d = paved(x, z), f = sm(d / 2.5);
    return S0(x) - 0.12 * (1 - sm(d / 1.2)) + f * (0.35 * vnoise(x * 0.12, 2, z * 0.12) + 9 * sm((-z - 26) / 30) * (0.55 + 0.45 * Math.sin(x * 0.045 + 1))); };
  // разрез z=0
  const B = (k, x) => { const s = S(x, 0), bed = x >= 0 && x <= BL; const top = bed ? 0.03 : s;
    if (k === 0) return top; if (k === 1) return bed ? -D(x) : top; if (k === 2) return bed ? -D(x) - 0.07 : top;
    if (k === 3) return Math.min(top, -1.1) - 0.7 - 0.15 * Math.sin(x * 0.2); if (k === 4) return -3.4 - 0.3 * Math.sin(x * 0.09 + 1); return -40; };
  cutFace(K, ['gravel', 'fabric', 'soil', 'clay', 'rock'], B, -260, 300, [], 0, 0.5);
  ground(K, S, 'grass', -260, 300, -90, 1.0);
  hills2(K, 'hillMid', -89.5, -150, (x, z) => S0(x) + 9 + 22 * sm((-z - 90) / 50) * (0.5 + 0.5 * Math.sin(x * 0.03 + 0.4)) + 3 * vnoise(x * 0.06, 1, z * 0.06), 4);
  hills2(K, 'hillFar', -148, -260, (x, z) => S0(x) + 30 + 45 * sm((-z - 148) / 90) * (0.5 + 0.5 * Math.sin(x * 0.022 + 2.2)) + 5 * vnoise(x * 0.04, 3, z * 0.04), 7);
  // камни в глубине среза
  { const r = rnd(4); for (let i = 0; i < 70; i++) { const x = lerp(-220, 190, r()), y = -lerp(1.6, 9, r()); add(blob(0.15 + r() * 0.25, i, 0.25, 1.3, 1.3, 0.8, 0.5), 'rock', x, y, 0.03, {cast: false}); } }

  // ── полосы: лента по оси zf(x), ширина w, высота над S0 (или своя yf), со «юбкой» вниз
  const ribbon = (x0, x1, zf, w, role, o = {}) => { const P = [], dx = o.dx ?? 1;
    const yf = o.yf ?? ((x) => S0(x) + (o.dy ?? 0.06));
    for (let x = x0; x < x1 - 1e-6; x += dx) { const xb = Math.min(x1, x + dx); if (o.mask && !o.mask(x + dx / 2)) continue;
      const a = [x, yf(x), zf(x)], b = [xb, yf(xb), zf(xb)];
      const q = (p, s, dy = 0) => [p[0], p[1] + dy, p[2] + s * w / 2];
      const tri = (A, B2, C) => P.push(...A, ...B2, ...C);
      tri(q(a, -1), q(a, 1), q(b, 1)); tri(q(a, -1), q(b, 1), q(b, -1));
      if (o.skirt) for (const s of [-1, 1]) { tri(q(a, s), q(a, s, -0.35), q(b, s, -0.35)); tri(q(a, s), q(b, s, -0.35), q(b, s)); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
    return add(g, role, 0, 0, 0, {cast: false, mat: {side: THREE.DoubleSide}}); };
  ribbon(-300, 320, () => -13, 8.4, 'asphalt', {skirt: true});
  ribbon(-300, 320, () => -19.9, 4.6, 'asphalt', {skirt: true});
  ribbon(-48, 1, (x) => zc(x), 4.4, 'asphalt', {skirt: true, dx: 0.5});
  ribbon(-2, BL + 3, () => -6.05, 2.9, 'serv', {skirt: true, yf: (x) => S0(x) + 0.05, dx: 2});
  // разметка: края, пунктир, жёлтая у разделителя
  ribbon(-300, 320, () => -9.15, 0.16, 'line', {dy: 0.085, mask: (x) => x < -46 || x > 0});
  ribbon(-300, 320, () => -16.85, 0.16, 'lineY', {dy: 0.085});
  ribbon(-300, 320, () => -13, 0.15, 'line', {dy: 0.085, dx: 3, mask: (x) => ((x % 12) + 12) % 12 < 3});
  ribbon(-300, 320, () => -21.9, 0.16, 'line', {dy: 0.085});
  // отбойник посередине
  ribbon(-300, 320, () => -17.45, 0.5, 'barrier', {yf: (x) => S0(x) + 0.75, skirt: true, dx: 2});
  // ── ловушка: гравий сверху, бордюры, вал в конце
  { const g = new THREE.PlaneGeometry(BL, 4.4, 80, 4); g.rotateX(-Math.PI / 2); g.translate(BL / 2, 0.03, -2.2); add(g, 'gravel', 0, 0, 0, {cast: false}); }
  box(BL + 0.5, 0.45, 0.3, 'concrete', BL / 2, 0.05, -4.5, {r: 0.04});
  add(blob(3, 77, 0.15, 1.2, 1.4, 0.35, 0.9), 'gravel', BL + 1.5, 0.2, -2.2, {cast: false});
  // колеи
  const ruts = [-1.0, 1.0].map((s) => { const m = box(1, 0.02, 0.7, 'rut', 0, 0.042, -2.1 + s, {cast: false, r: 0.005}); m.visible = false; return m; });
  // якоря вдоль служебной дороги
  for (let x = 8; x < BL; x += 20) { box(0.8, 0.55, 0.8, 'concrete', x, 0.2, -8.1, {r: 0.06}); add(new THREE.TorusGeometry(0.16, 0.035, 6, 14), 'metal', x, 0.6, -8.1, {rot: [0, Math.PI / 2, 0]}); }

  // ── камни в срезе: круглые, щебень, стекло (InstancedMesh)
  const PB = []; { const r = rnd(11); for (let x = 0.08; x < BL; x += 0.15) { const d = D(x); for (let y = -0.06; y > -d + 0.03; y -= 0.14) if (x < 75 || r() < 0.4)
    PB.push({x: x + (r() - 0.5) * 0.07, y: y + (r() - 0.5) * 0.06, r: 0.055 + r() * 0.025, c: r(), a: r() * 6, b: r() * 6}); } }
  const mkI = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, PB.length); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; scene.add(m); return m; };
  const round = mkI(blob(1, 3, 0.08, 1.2, 1, 0.85, 1), new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.9, flatShading: true}));
  const crush = mkI(new THREE.IcosahedronGeometry(1.25, 0), new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.95, flatShading: true}));
  const glassM = new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.12, metalness: 0.1, flatShading: false, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.12});
  const glass = mkI(new THREE.SphereGeometry(1, 14, 10), glassM);
  { const cR = [new THREE.Color('#c9bba0'), new THREE.Color('#a89c88'), new THREE.Color('#d8cdb6'), new THREE.Color('#9a9285')], cC = [new THREE.Color('#7d8290'), new THREE.Color('#9599a3'), new THREE.Color('#6c707c')],
    cG = [new THREE.Color('#4fb0e8'), new THREE.Color('#5cc47a'), new THREE.Color('#e8b440'), new THREE.Color('#e86a5a'), new THREE.Color('#a87ee0')];
    PB.forEach((p, i) => { round.setColorAt(i, cR[Math.floor(p.c * 4)]); crush.setColorAt(i, cC[Math.floor(p.c * 3)]); glass.setColorAt(i, cG[Math.floor(p.c * 5)]); }); }
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), E = new THREE.Euler();
  const setPeb = (m, k, kind) => { for (let i = 0; i < PB.length; i++) { const p = PB[i]; E.set(p.a, p.b, kind === 1 ? p.a * 2 : 0); Q.setFromEuler(E); V.set(p.x, p.y, 0.0);
    const s = Math.max(0.0001, k * p.r * (kind === 1 ? 1.05 : kind === 2 ? 0.92 : 1)); Sc.set(s, s, s); M4.compose(V, Q, Sc); m.setMatrixAt(i, M4); } m.instanceMatrix.needsUpdate = true; m.visible = k > 0.001; };
  let lastK = '';
  // поверхность ловушки: мелкие камешки
  { const r = rnd(21), N = 5200, g = new THREE.IcosahedronGeometry(0.06, 0), m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({color: '#c4b8a2', roughness: 1, flatShading: true}), N);
    m.receiveShadow = true; for (let i = 0; i < N; i++) { V.set(r() * BL, 0.02, -0.1 - r() * 4.2); E.set(r() * 6, r() * 6, 0); Q.setFromEuler(E); Sc.set(1 + r(), 0.6, 1 + r()); M4.compose(V, Q, Sc); m.setMatrixAt(i, M4); } scene.add(m); }
  // линейка 1 м в срезе
  const ruler = new THREE.Group(); ruler.position.set(24.3, 0, 0.16); scene.add(ruler);
  { const c = document.createElement('canvas'); c.width = 64; c.height = 640; const g = c.getContext('2d'); for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#2b2b2b' : '#f0c040'; g.fillRect(0, i * 64, 64, 64); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const m = add(new THREE.PlaneGeometry(0.16, 1.0), 'rulerC', 0, -0.5, 0, {parent: ruler, cast: false, material: new THREE.MeshBasicMaterial({map: tx})}); m.renderOrder = 4; }

  // ── знаки
  const sign = (lines, bg, fg, w, h, x, y, z, ry, post = 2) => { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(14, 14, c.width - 28, c.height - 28);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const fs = c.height / (lines.length + 0.9); g.font = `bold ${Math.round(fs * 0.78)}px Arial`;
    lines.forEach((l, i) => g.fillText(l, c.width / 2, c.height / 2 + (i - (lines.length - 1) / 2) * fs));
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; scene.add(grp);
    add(new THREE.PlaneGeometry(w, h), 'x', 0, h / 2 + post, 0.06, {parent: grp, material: new THREE.MeshBasicMaterial({map: tx})});
    box(w + 0.1, h + 0.1, 0.08, 'metal', 0, h / 2 + post, 0, {parent: grp, r: 0.02});
    for (const s of [-1, 1]) box(0.12, h + post, 0.12, 'metal', s * w * 0.32, (h + post) / 2, -0.1, {parent: grp, r: 0.02}); return grp; };
  sign(['RUNAWAY', 'TRUCK RAMP'], '#1f6b45', '#ffffff', 3.4, 1.7, -14, S0(-14), -7.6, -0.75, 2.4);
  sign(['RUNAWAY TRUCK', 'RAMP 1 MILE'], '#1f6b45', '#ffffff', 3.6, 1.6, -150, S0(-150), -7.8, -0.75, 2.4);
  { const g = sign(['7%', 'GRADE'], '#f0c040', '#222222', 1.3, 1.3, -125, S0(-125), -7.9, -0.75, 1.8); g.children[0].rotation.z = Math.PI / 4; g.children[1].rotation.z = Math.PI / 4; }
  sign(['TRUCKS', 'LOW GEAR'], '#ffffff', '#222222', 1.4, 1.2, -95, S0(-95), -7.9, -0.75, 1.8);

  // ── природа: дубы, кусты, облака
  { const r = rnd(9); let n = 0; for (let i = 0; i < 4000 && n < 150; i++) { const x = lerp(-255, 295, r()), z = lerp(-1, -88, r()); if (paved(x, z) < 3) continue; const bg = z < -24; if (!bg && (x > -8 || z > -2.5)) continue;
    if (bg && r() < 0.45) { tree(x, S(x, z) - 0.15, z, 1.6 + r() * 1.2, 1.3 + r() * 0.9, i * 7, {leafA: 'leaf', leafB: 'leaf2'}); }
    else add(blob(0.6 + r() * 0.7, i, 0.2, 1.4, 1.3, 0.75, 1.1), 'bush', x, S(x, z) + 0.2, z); n++; } }
  const clouds = [cloud(sky, -40, 60, -200, 7, 51), cloud(sky, 60, 70, -230, 8, 52), cloud(sky, 150, 58, -190, 6, 53), cloud(sky, -150, 64, -210, 6, 54)];

  // ── колесо
  const wheelsAll = [];
  const hotM = new THREE.MeshStandardMaterial({color: '#4a4d55', roughness: 0.6, flatShading: true, emissive: new THREE.Color('#ff4a1a'), emissiveIntensity: 0});
  const wheel = (parent, x, z, dual, hot = true) => { const w = new THREE.Group(); w.position.set(x, 0.52, z); parent.add(w); const s = Math.sign(z);
    cyl(0.52, 0.52, dual ? 0.6 : 0.32, 'tyre', 0, 0, 0, {parent: w, rot: [Math.PI / 2, 0, 0], seg: 16});
    cyl(0.3, 0.3, (dual ? 0.6 : 0.32) + 0.02, 'chrome', 0, 0, 0, {parent: w, rot: [Math.PI / 2, 0, 0], seg: 12});
    if (hot) { const m = add(new THREE.CylinderGeometry(0.2, 0.2, (dual ? 0.6 : 0.32) + 0.04, 10), 'x', 0, 0, 0, {parent: w, rot: [Math.PI / 2, 0, 0], material: hotM}); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; cyl(0.03, 0.03, (dual ? 0.6 : 0.32) + 0.06, 'metal', 0.22 * Math.cos(a), 0.22 * Math.sin(a), 0, {parent: w, rot: [Math.PI / 2, 0, 0], seg: 5}); }
    wheelsAll.push(w); return w; };
  // ── тягач (начало координат — середина между передом и задним мостом, x вперёд)
  const tractor = new THREE.Group(); tractor.rotation.order = 'YZX'; scene.add(tractor);
  box(6.4, 0.35, 1.0, 'metal', -0.1, 1.0, 0, {parent: tractor});
  box(1.9, 1.15, 2.1, 'cab', 2.1, 1.72, 0, {parent: tractor, r: 0.18}); // капот
  box(0.12, 0.95, 1.3, 'chrome', 3.08, 1.65, 0, {parent: tractor, r: 0.03}); // решётка
  box(0.32, 0.38, 2.5, 'chrome', 3.12, 0.9, 0, {parent: tractor, r: 0.06});
  for (const s of [-1, 1]) { box(0.08, 0.22, 0.4, 'lamp', 3.07, 1.85, s * 0.85, {parent: tractor, r: 0.03, mat: {emissive: true, ei: 0.6}});
    box(1.5, 0.12, 0.5, 'cab', 2.2, 1.15, s * 1.2, {parent: tractor, r: 0.05}); } // крылья
  box(1.9, 2.15, 2.5, 'cab', 0.35, 2.45, 0, {parent: tractor, r: 0.14}); // кабина
  box(1.5, 2.5, 2.5, 'cab', -1.25, 2.62, 0, {parent: tractor, r: 0.14}); // спальник
  box(0.08, 0.85, 2.15, 'glassDark', 1.3, 3.0, 0, {parent: tractor, r: 0.03, rot: [0, 0, 0.12]});
  for (const s of [-1, 1]) { box(0.95, 0.7, 0.08, 'glassDark', 0.45, 2.95, s * 1.23, {parent: tractor, r: 0.03});
    cyl(0.09, 0.09, 2.8, 'chrome', -0.55, 2.9, s * 1.18, {parent: tractor, seg: 8}); // трубы
    cyl(0.34, 0.34, 1.1, 'chrome', 0.75, 0.95, s * 1.02, {parent: tractor, rot: [0, 0, Math.PI / 2], seg: 12}); // баки
    box(0.06, 0.6, 0.55, 'tyre', -3.3, 0.6, s * 0.95, {parent: tractor, r: 0.02}); } // брызговики
  box(1.3, 0.14, 1.3, 'metal', -2.3, 1.25, 0, {parent: tractor});
  const trW = [wheel(tractor, 1.9, 1.0, false, false), wheel(tractor, 1.9, -1.0, false, false), wheel(tractor, -1.6, 0.95, true), wheel(tractor, -1.6, -0.95, true), wheel(tractor, -2.9, 0.95, true), wheel(tractor, -2.9, -0.95, true)];
  // ── полуприцеп (начало — шкворень, x вперёд)
  const trailer = new THREE.Group(); trailer.rotation.order = 'YZX'; scene.add(trailer);
  box(14.9, 2.9, 2.55, 'trailer', -6.55, 2.85, 0, {parent: trailer, r: 0.06});
  for (const s of [-1, 1]) box(13.8, 0.28, 0.05, 'stripe', -6.8, 2.2, s * 1.29, {parent: trailer, r: 0.01});
  box(13.5, 0.25, 1.0, 'metal', -6.8, 1.3, 0, {parent: trailer});
  for (const s of [-1, 1]) box(0.12, 1.0, 0.12, 'metal', -1.7, 0.75, s * 0.9, {parent: trailer, r: 0.02});
  box(0.3, 0.3, 2.4, 'cab', -14.0, 1.0, 0, {parent: trailer, r: 0.04});
  const tlW = [wheel(trailer, -11.55, 0.95, true), wheel(trailer, -11.55, -0.95, true), wheel(trailer, -12.85, 0.95, true), wheel(trailer, -12.85, -0.95, true)];

  // ── эвакуатор (начало — передний бампер, x вперёд)
  const wreck = new THREE.Group(); scene.add(wreck);
  box(9.2, 0.35, 1.0, 'metal', -4.6, 1.0, 0, {parent: wreck});
  box(1.6, 1.1, 2.1, 'wreck', -0.9, 1.7, 0, {parent: wreck, r: 0.16});
  box(1.9, 2.0, 2.4, 'wreck', -2.7, 2.35, 0, {parent: wreck, r: 0.14});
  box(0.08, 0.8, 2.05, 'glassDark', -1.72, 2.85, 0, {parent: wreck, r: 0.03, rot: [0, 0, 0.12]});
  box(0.3, 0.35, 2.4, 'chrome', -0.05, 0.9, 0, {parent: wreck, r: 0.05});
  const beacon = new THREE.MeshStandardMaterial({color: '#ff9a2a', emissive: new THREE.Color('#ff8a1a'), emissiveIntensity: 0.3, flatShading: true});
  add(new THREE.BoxGeometry(0.3, 0.16, 1.6), 'x', -2.6, 3.45, 0, {parent: wreck, material: beacon});
  box(5.0, 1.0, 2.3, 'metal', -6.2, 1.55, 0, {parent: wreck, r: 0.08});
  { const b = box(0.45, 0.45, 4.8, 'wreck', 0, 0, 0, {parent: wreck, r: 0.05}); b.geometry = K.rbox(4.8, 0.45, 0.45, 0.05); b.position.set(-7.0, 2.6, 0); b.rotation.z = -0.32; }
  const wkW = [wheel(wreck, -1.0, 1.0, false, false), wheel(wreck, -1.0, -1.0, false, false), wheel(wreck, -6.3, 0.95, true, false), wheel(wreck, -6.3, -0.95, true, false), wheel(wreck, -7.6, 0.95, true, false), wheel(wreck, -7.6, -0.95, true, false)];
  const cableM = new THREE.MeshStandardMaterial({color: '#2b2d33', roughness: 0.8});
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 6), cableM); scene.add(cable);
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 6), cableM); scene.add(chain);
  const span = (m, A, Bp) => { const a = new THREE.Vector3(...A), b = new THREE.Vector3(...Bp); m.position.copy(a.clone().add(b).multiplyScalar(0.5)); m.scale.set(1, a.distanceTo(b), 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize()); };

  // ── попутные/встречные машины
  const cars = [['car1', -15, 24, 0], ['car2', -19.9, -22, 80], ['car4', -21.0, -20, 260], ['car3', -15, 23, 300], ['car2', -11, 21, 420]].map(([role, z, v, x0]) => {
    const g = new THREE.Group(); scene.add(g); box(4.4, 0.8, 1.8, role, 0, 0.75, 0, {parent: g, r: 0.18}); box(2.3, 0.65, 1.6, role, -0.3, 1.45, 0, {parent: g, r: 0.18});
    box(2.0, 0.5, 1.64, 'glassDark', -0.3, 1.45, 0, {parent: g, r: 0.1}); for (const wx of [-1.4, 1.4]) for (const wz of [-0.82, 0.82]) cyl(0.36, 0.36, 0.22, 'tyre', wx, 0.36, wz, {parent: g, rot: [Math.PI / 2, 0, 0], seg: 12});
    if (v < 0) g.rotation.y = Math.PI; return {g, z, v, x0}; });

  // ── дым тормозов (полупрозрачные клубы, тянутся за колёсами) и брызги гравия
  const smokeM = new THREE.MeshStandardMaterial({color: '#ebe6de', roughness: 1, flatShading: true, transparent: true, opacity: 0.6, depthWrite: false});
  const NS = 14, puffs = []; for (let e = 0; e < 3; e++) for (let i = 0; i < NS; i++) { const m = new THREE.Mesh(blob(0.5, 90 + i + e * 20, 0.2, 1.6), smokeM); m.renderOrder = 6; scene.add(m); puffs.push({m, e, i}); }
  const NP = 160, spray = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.07, 0), new THREE.MeshStandardMaterial({color: '#c4b8a2', roughness: 1, flatShading: true}), NP);
  spray.frustumCulled = false; scene.add(spray); const SP = []; { const r = rnd(31); for (let i = 0; i < NP; i++) SP.push([r(), r() * 2 - 1, r(), r() < 0.5 ? 0 : 1, r()]); }

  const place = (grp, A, Bp, y0) => { grp.position.set((A[0] + Bp[0]) / 2, (A[1] + Bp[1]) / 2, (A[2] + Bp[2]) / 2); grp.rotation.y = Math.atan2(-(A[2] - Bp[2]), A[0] - Bp[0]);
    grp.rotation.z = Math.atan2(A[1] - Bp[1], Math.hypot(A[0] - Bp[0], A[2] - Bp[2])); };

  const animate = (q) => {
    const t = q.t ?? 0, X = truckX(t), hot = q.hot ?? 1, cr = q.crush ?? 0, gl = q.glass ?? 0, mul = 1 - 0.85 * sm(cr);
    const pt = (x) => [x, hy(x, t, mul), zc(x)];
    // тягач и прицеп
    place(tractor, pt(X), pt(X - 6.2), 0); const pk = pt(X - 4.8), pr = pt(X - 17);
    trailer.position.set(...pk); trailer.rotation.y = Math.atan2(-(pk[2] - pr[2]), pk[0] - pr[0]); trailer.rotation.z = Math.atan2(pk[1] - pr[1], 12.2);
    // подъём прицепа: шкворень на 1,1 м над землёй тягача — прицеп целиком на своих колёсах
    const spinA = (q.spin ?? 0) * t * 9; const ang = -X / 0.52 - spinA;
    wheelsAll.forEach((w) => { if (w.parent !== wreck) w.rotation.z = ang; });
    hotM.emissiveIntensity = 1.7 * hot * (0.85 + 0.15 * Math.sin(t * 7));
    // колеи
    const rear = X - 17.5; ruts.forEach((m) => { m.visible = rear > 0.5; const L = Math.max(0.1, Math.min(rear, BL)); m.scale.x = L; m.position.x = L / 2; });
    // эвакуатор
    const WX = wreckX(t); wreck.visible = WX > -150; const wa = [WX, S0(WX) + 0.05, zw(WX)], wb = [WX - 8, S0(WX - 8) + 0.05, zw(WX - 8)];
    place(wreck, wa, wb, 0); wreck.position.y -= 0; wkW.forEach((w) => { w.rotation.z = -WX / 0.52; }); beacon.emissiveIntensity = (q.beacon ?? 0) * (Math.sin(t * 9) > 0 ? 1.6 : 0.25);
    const tip = new THREE.Vector3(-9.3, 3.35, 0).applyEuler(wreck.rotation).add(wreck.position);
    const hook = new THREE.Vector3(3.2, 0.9, 0).applyEuler(tractor.rotation).add(tractor.position);
    const cb = q.cable ?? 0; cable.visible = cb > 0.01; if (cable.visible) span(cable, [tip.x, tip.y, tip.z], [lerp(tip.x, hook.x, cb), lerp(tip.y, hook.y, cb), lerp(tip.z, hook.z, cb)]);
    const fr = new THREE.Vector3(0.2, 0.7, 0).applyEuler(wreck.rotation).add(wreck.position); chain.visible = cb > 0.01; if (chain.visible) span(chain, [fr.x, fr.y, fr.z], [lerp(fr.x, 68, sm(cb * 1.5)), lerp(fr.y, 0.6, sm(cb * 1.5)), lerp(fr.z, -8.1, sm(cb * 1.5))]);
    // камни в срезе
    const kR = (1 - sm(cr * 1.6)) * (1 - sm(gl * 1.6)), kC = sm(cr * 1.6 - 0.6), kG = sm(gl * 1.6 - 0.6);
    const key = `${kR.toFixed(4)}_${kC.toFixed(4)}_${kG.toFixed(4)}`; if (key !== lastK) { setPeb(round, kR, 0); setPeb(crush, kC, 1); setPeb(glass, kG, 2); lastK = key; }
    ruler.visible = (q.ruler ?? 0) > 0.01; ruler.scale.set(1, Math.max(0.01, sm(q.ruler ?? 0)) * D(24.3), 1);
    // машины
    cars.forEach((c) => { const x = ((c.x0 + c.v * t) % 640 + 640) % 640 - 330; c.g.position.set(x, S0(x) + 0.06, c.z); c.g.rotation.z = (c.v > 0 ? 1 : -1) * Math.atan(S0(x + 1) - S0(x)); c.g.visible = x > -320 && x < 300; });
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.4 + 0.1 * i); });
    // дым: эмиттеры — задние мосты тягача и прицепа (дальше по времени — назад по пути)
    const sp = Math.max(0, (truckX(t + 0.05) - X) / 0.05);
    puffs.forEach(({m, e, i}) => { const u = ((i / NS + t * 0.9) % 1 + 1) % 1, age = u * 1.6, xe = truckX(t - age) - [5.2, 17.0, 12.2][e]; const p = pt(xe);
      const zs = e === 2 ? -1.3 : 1.3; m.position.set(p[0] - age * 0.6, p[1] + 0.5 + age * 1.6, p[2] + zs * (1 + age * 0.4));
      const k = hot * sm(sp / 4) * (1 - sm((u - 0.7) / 0.3)) * sm(u / 0.08); m.visible = k > 0.02; m.scale.setScalar(Math.max(0.01, k * (0.35 + age * 0.6))); m.rotation.set(u * 2 + i, i, u); });
    // брызги гравия у колёс в ловушке
    const bedK = sm((X - 2) / 3) * sm(sp / 1.5) + (q.spin ?? 0); spray.visible = bedK > 0.02;
    for (let i = 0; i < NP; i++) { const s = SP[i], u = ((s[0] + t * 2.2) % 1 + 1) % 1, base = s[3] ? X - 0.6 : X - 4.6, b = pt(base);
      V.set(b[0] + 0.3 + u * (1.2 + sp * 0.12) * (0.5 + s[2]), b[1] + 0.1 + u * (1 - u) * 3.2 * (0.6 + s[4]), b[2] + (s[1] > 0 ? 1 : -1) * (1.25 + u * 1.4 * Math.abs(s[1])));
      Sc.setScalar(Math.max(0.0001, bedK * (1 - u) * (0.8 + s[2]))); M4.compose(V, Q.identity(), Sc); spray.setMatrixAt(i, M4); }
    spray.instanceMatrix.needsUpdate = true;
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
