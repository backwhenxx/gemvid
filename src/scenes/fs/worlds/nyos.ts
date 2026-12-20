// @ts-nocheck
// Мир «Озеро Ньос, 1986» (20.12): кратерное озеро в Камеруне, срез по центру (z=0). Под озером — туф, базальт,
// трещины и магма; в нижнем холодном слое воды растворён газ (точки). Справа-сзади — естественная плотина и долина
// с деревней. q: erupt — фонтан из центра; gas — облако CO2 растекается по долине; dark — окна гаснут;
// rust — вода ржавеет; seep — пузыри из магмы по трещинам; sat — сколько газа растворено (точки);
// boil — точки всплывают и растут; slide — оползень со стены; pipe — труба опускается; flow — пузыри в трубе;
// fount — фонтан трубы 1; f2, f3 — трубы 2 и 3. Каркас — peigneur.ts.
import * as THREE from 'three';
import {makeKit, cutFace, hills, house, rnd, sm, lerp, hash3, vnoise} from '../kit';

const A = 16, B = 12, D = 20, CHEM = -6, BOT = -56;
const O = [12, -7], E = [32, -34], VL = Math.hypot(E[0] - O[0], E[1] - O[1]), VD = [(E[0] - O[0]) / VL, (E[1] - O[1]) / VL];
const rr = (x, z) => Math.sqrt((x / A) ** 2 + (z / B) ** 2);
const valley = (x, z) => {
  const px = x - O[0], pz = z - O[1], t = (px * VD[0] + pz * VD[1]) / VL, tc = Math.min(1.15, Math.max(0, t));
  const dist = Math.hypot(px - VD[0] * tc * VL, pz - VD[1] * tc * VL);
  return {t, tc, dist, floor: lerp(0.8, -6, Math.min(1, tc)) - 0.4 * Math.max(0, tc - 1)};
};
const outside = (x, z) => {
  const r = rr(x, z);
  let y = 5 + 1.4 * vnoise(x * 0.12, 2, z * 0.12) + 2.2 * sm((r - 1.7) / 1.6) - 0.6 * sm((z + 0) / -1) * 0;
  const v = valley(x, z);
  if (v.t > -0.15) { const m = (1 - sm((v.dist - 3.5) / 11)) * sm((v.t + 0.15) / 0.15); y = lerp(y, v.floor, m); }
  return y;
};
export function S(x, z) {
  const r = rr(x, z);
  if (r < 1) return -D * Math.pow(1 - r * r, 0.55);
  const o = outside(x, z);
  if (r < 1.3) return o * sm((r - 1) / 0.3) ** 0.8;
  return o;
}
const LAYERS = ['soil', 'tuff', 'basalt'];
const bound = (k, x) => {
  const s = S(x, 0);
  if (k === 0) return s;
  if (k === 1) return s - 0.7;
  if (k === 2) return Math.min(s - 0.7, -10 + 1.5 * Math.sin(x * 0.2));
  return BOT;
};
const CRACKS = [[[-8, -38], [-6.5, -33], [-8, -28], [-6.6, -23], [-7, S(-7, 0) - 0.2]], [[2, -37], [0.8, -31], [2.2, -26], [1.2, S(1.2, 0) - 0.2]], [[8.5, -38], [9.8, -33], [8.6, -28], [10, -23], [10.3, S(10.3, 0) - 0.2]]];
const vAt = (t) => [O[0] + VD[0] * t * VL, O[1] + VD[1] * t * VL];

export const T = {
  lake: [-6, 0.2, -6], outlet: [12.5, 1, -8], village: [22, -3, -21], cloud: [4, 5, -6], low: [-3, -13, 0.05],
  up: [3, -3, 0.05], magma: [0, -42, 0.05], crack: [8.6, -28, 0.05], pipe: [-4, -10, -0.6], fount: [-4, 3.5, -1.2],
  raft: [-4, 0.5, -1.2], slide: [-13, 2, -6], layer: [22, 1.5, -19], depth: [0, -19.5, 0.05], bottom: [-9, -15, 0.05],
};
export const CAMS = {
  eve: {pos: [-8, 15, 42], look: [8, -2, -14], fov: 40},
  eve2: {pos: [-5, 13, 36], look: [6, 0, -10], fov: 40},
  gas: {pos: [-4, 19, 28], look: [16, -3, -20], fov: 40},
  village: {pos: [12, 20, 0], look: [23, -5, -25], fov: 40},
  village2: {pos: [15, 16, -6], look: [24, -6, -27], fov: 40},
  rust: {pos: [0, 34, 6], look: [0, 0, -14], fov: 40},
  rust2: {pos: [2, 30, 3], look: [1, 0, -14], fov: 40},
  cut: {pos: [0, -16, 80], look: [0, -20, 0], fov: 40},
  deep: {pos: [0, -12, 50], look: [0, -12, 0], fov: 40},
  deep2: {pos: [-3, -12, 40], look: [-3, -11, 0], fov: 40},
  magma: {pos: [2, -30, 42], look: [2, -34, 0], fov: 40},
  slide: {pos: [-5, 6, 20], look: [-12, 0.5, -5], fov: 40},
  boil: {pos: [0, -7, 46], look: [0, -9, 0], fov: 40},
  boil2: {pos: [0, -2, 40], look: [0, -4, -2], fov: 40},
  raft: {pos: [-1, 4, 20], look: [-4, 0.5, -1.2], fov: 40},
  pipecut: {pos: [-3, -7, 32], look: [-4, -8, 0], fov: 40},
  fount: {pos: [0, 4, 17], look: [-4, 3, -1.2], fov: 40},
  three: {pos: [4, 15, 40], look: [0, 0, -8], fov: 40},
  midEnd: {pos: [0, -18, 62], look: [0, -18, -2], fov: 42},
  hookA: {pos: [-41.35, 20, 11.05], look: [0, 2, -4], fov: 42},
  hookB: {pos: [6.25, 13, 31.45], look: [0, 2, -4], fov: 42},
  cover: {pos: [6, 12, 34], look: [0, 0, -5], fov: 40},
};
export const ORBITS = {
  hook: {c: [0, 2, -4], r: [44, 36], h: [18, 11], a: [-70, 10], fov: 42},
  mid: {c: [0, -18, -2], r: [44, 64], h: [26, 0], a: [55, 0], fov: 42},
  fin: {c: [0, 2, -4], r: [36, 44], h: [11, 18], a: [30, -70], fov: 42},
};

export function build(scene, sky) {
  const K = makeKit(scene, {grass: '#86b552', soil: '#5e4a3a', tuff: '#a08a72', basalt: '#5f5a5c', magma: '#ff7a2a', magmaHot: '#ffc04a', crack: '#7a3a22', rock: '#8a7c6e',
    roof: '#a65a3a', wall: '#e8d8bc', leaf: '#3f8a46', leaf2: '#5aa04c', leafDark: '#2f6e40', wood: '#a07850', raft: '#e0b040', steel: '#d6dade'});
  const {add, box, cyl, blob, cloud} = K;
  cutFace(K, LAYERS, bound, -70, 70, [], 0, 0.25);

  // ── земля: сетка с цветами (трава, скалы на стенах кратера, ил под водой)
  {
    const xs = [], zs = [];
    for (let x = -70; x <= 70 + 1e-6; x += Math.abs(x) < 26 ? 0.6 : 1.5) xs.push(+x.toFixed(2));
    for (let z = 0; z >= -70 - 1e-6; z -= z > -36 ? 0.6 : 1.5) zs.push(+z.toFixed(2));
    const nx = xs.length, P = [], C = [], I = [];
    const cG = new THREE.Color('#7fae4e'), cG2 = new THREE.Color('#9cc35e'), cR = new THREE.Color('#8a7a6c'), cR2 = new THREE.Color('#a39282'), cM = new THREE.Color('#5c4c3e'), cP = new THREE.Color('#b5a070'), tc = new THREE.Color();
    for (let j = 0; j < zs.length; j++) for (let i = 0; i < nx; i++) {
      let x = xs[i], z = zs[j];
      if (j > 0 && i > 0 && i < nx - 1) { x += (hash3(i, j, 1) - 0.5) * 0.16; z += (hash3(i, j, 2) - 0.5) * 0.16; }
      const y = S(x, z); P.push(x, y, z);
      const g = Math.hypot(S(x + 0.5, z) - S(x - 0.5, z), S(x, z + 0.5) - S(x, z - 0.5));
      const r = rr(x, z), v = valley(x, z);
      if (r < 1.01 && y < 0.2) tc.copy(cM);
      else if (g > 1.0) tc.copy(cR).lerp(cR2, hash3(i, j, 7));
      else if (v.t > 0 && v.dist < 1.2) tc.copy(cP);
      else tc.copy(cG).lerp(cG2, hash3(Math.round(x), Math.round(z), 5) * 0.7);
      C.push(tc.r, tc.g, tc.b);
    }
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide})); m.receiveShadow = true; scene.add(m);
  }
  hills(K, 'hillMid', -69, -130, (x, z) => 6 + 9 * sm((-z - 69) / 40) * (0.55 + 0.45 * Math.sin(x * 0.05 + 0.8)) + 1.2 * vnoise(x * 0.12, 0, z * 0.12), 3);
  hills(K, 'hillFar', -125, -220, (x, z) => 10 + 22 * sm((-z - 125) / 70) * (0.5 + 0.5 * Math.sin(x * 0.035 + 2.5)) + 2 * vnoise(x * 0.06, 3, z * 0.06), 5);

  // ── магма и трещины на срезе
  { const sh = new THREE.Shape(); const N = 40;
    for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, k = 1 + 0.08 * Math.sin(a * 5 + 1) + 0.05 * Math.sin(a * 9); const x = Math.cos(a) * 14 * k, y = -43 + Math.sin(a) * 5.5 * k; i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
    add(new THREE.ShapeGeometry(sh), 'magma', 0, 0, 0.04, {cast: false, mat: {emissive: 1, ei: 0.85, smooth: true}});
    const sh2 = new THREE.Shape(); for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, x = Math.cos(a) * 9, y = -42.5 + Math.sin(a) * 3; i ? sh2.lineTo(x, y) : sh2.moveTo(x, y); }
    add(new THREE.ShapeGeometry(sh2), 'magmaHot', 0, 0, 0.07, {cast: false, mat: {emissive: 1, ei: 1.0, smooth: true}});
  }
  for (const c of CRACKS) for (let i = 0; i < c.length - 1; i++) {
    const [x0, y0] = c[i], [x1, y1] = c[i + 1], L = Math.hypot(x1 - x0, y1 - y0);
    const m = box(0.34, L + 0.3, 0.02, 'crack', (x0 + x1) / 2, (y0 + y1) / 2, 0.05, {cast: false, r: 0.005, mat: {emissive: 1, ei: 0.35}}); m.rotation.z = Math.atan2(x0 - x1, y1 - y0);
  }

  // ── вода: поверхность (полуэллипс), срез двумя слоями
  const NR = 26, NA = 64, wP = new Float32Array((NR + 1) * (NA + 1) * 3), wC = new Float32Array(wP.length), wI = [];
  for (let i = 0; i < NR; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + 1, c = a + NA + 1, d = c + 1; wI.push(a, c, b, b, c, d); }
  const wG = new THREE.BufferGeometry(); wG.setAttribute('position', new THREE.BufferAttribute(wP, 3)); wG.setAttribute('color', new THREE.BufferAttribute(wC, 3)); wG.setIndex(wI);
  const wTop = new THREE.Mesh(wG, new THREE.MeshStandardMaterial({vertexColors: true, transparent: true, opacity: 0.88, roughness: 0.45, depthWrite: false, side: THREE.DoubleSide}));
  wTop.renderOrder = 6; wTop.frustumCulled = false; scene.add(wTop);
  const XS = []; for (let x = -A; x <= A + 1e-6; x += 0.2) XS.push(+x.toFixed(2));
  const strip = (mat, z, ro) => {
    const P = new Float32Array(XS.length * 6), I = [];
    for (let i = 0; i < XS.length - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I);
    const m = new THREE.Mesh(g, mat); m.renderOrder = ro; m.frustumCulled = false; scene.add(m);
    const set = (top, bot) => { XS.forEach((x, i) => { const t = top(x), b = Math.min(t, bot(x)); P.set([x, t, z, x, b, z], i * 6); }); g.attributes.position.needsUpdate = true; };
    return {m, set};
  };
  const upMat = new THREE.MeshBasicMaterial({color: '#5aa6d6', transparent: true, opacity: 0.62, depthWrite: false});
  const loMat = new THREE.MeshBasicMaterial({color: '#1f5a80', transparent: true, opacity: 0.8, depthWrite: false});
  const wUp = strip(upMat, 0.03, 7), wLo = strip(loMat, 0.03, 7);
  const Sb = XS.map((x) => S(x, 0));
  wLo.set((x) => CHEM, (x) => Sb[Math.round((x + A) / 0.2)]);

  // ── частицы: пузыри по трещинам, растворённый газ, пузыри в трубе
  const dotG = new THREE.IcosahedronGeometry(0.2, 0), dotM = new THREE.MeshBasicMaterial({color: '#e6f6ff'});
  const bubM = new THREE.MeshBasicMaterial({color: '#f2fbff', transparent: true, opacity: 0.9, depthWrite: false});
  const mk = (n, mat, ro) => Array.from({length: n}, () => { const m = new THREE.Mesh(dotG, mat); m.renderOrder = ro; m.visible = false; scene.add(m); return m; });
  const seepB = mk(30, bubM, 9);
  const R = rnd(41), dots = mk(80, dotM, 9).map((m, i) => {
    let x, y; for (let k = 0; k < 40; k++) { x = (R() - 0.5) * 2 * A * 0.9; const s = S(x, 0); y = lerp(s + 0.8, CHEM - 0.6, R()); if (s < CHEM - 1.5) break; }
    m.userData = {x, y, d: R() * 0.55, s: 0.7 + R() * 0.6, o: R()}; return m;
  });
  const pipeB = mk(16, bubM, 9);

  // ── фонтаны: столб + брызги
  const jetMat = new THREE.MeshStandardMaterial({color: '#e4f2fa', emissive: '#8fa8b8', transparent: true, opacity: 0.8, roughness: 0.5, depthWrite: false, side: THREE.DoubleSide});
  const sprayMat = new THREE.MeshStandardMaterial({color: '#f4fbff', emissive: '#9fb4c0', transparent: true, opacity: 0.85, roughness: 0.6, flatShading: true, depthWrite: false});
  const jet = (x, z, r0, r1, ns, seed) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, 1, 12, 1, true), jetMat); col.renderOrder = 8; scene.add(col);
    const sp = Array.from({length: ns}, (_, i) => { const m = new THREE.Mesh(blob(1, seed + i, 0.15, 1.4, 1, 1, 1, 1), sprayMat); m.renderOrder = 8; scene.add(m); return m; });
    return (h, t) => {
      col.visible = h > 0.05; col.scale.set(1, Math.max(0.01, h), 1); col.position.set(x, h / 2, z);
      sp.forEach((m, i) => {
        const u = ((t * 0.55 + i / ns) % 1 + 1) % 1, a = i * 2.4 + seed, rad = r1 * 0.8 + u * (r0 * 3 + h * 0.22);
        m.visible = h > 0.2; m.position.set(x + Math.cos(a) * rad, h * (1 + 0.15 * Math.sin(u * Math.PI)) - u * u * h * 0.9, z + Math.sin(a) * rad);
        m.scale.setScalar((r0 * 0.45 + h * 0.017) * (0.7 + 0.5 * Math.sin(u * Math.PI)));
      });
    };
  };
  const bigJet = jet(0, -4, 1.0, 2.4, 30, 300), j1 = jet(-4, -1.2, 0.14, 0.32, 8, 310), j2 = jet(4, -6, 0.14, 0.32, 8, 320), j3 = jet(-9, -6.5, 0.14, 0.32, 8, 330);

  // ── плоты и трубы
  const rafts = [[-4, -1.2], [4, -6], [-9, -6.5]].map(([x, z], i) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    box(2.4, 0.35, 2.0, 'raft', 0, 0.12, 0, {parent: g, r: 0.06});
    for (const s of [-1, 1]) cyl(0.3, 0.3, 2.2, 'steel', s * 0.9, 0.05, 0, {parent: g, rot: [Math.PI / 2, 0, 0], seg: 10});
    box(0.8, 0.7, 0.7, 'wall', 0.6, 0.65, -0.45, {parent: g, r: 0.04}); box(0.95, 0.08, 0.85, 'roof', 0.6, 1.04, -0.45, {parent: g, r: 0.02});
    cyl(0.32, 0.32, 0.5, 'steel', 0, 0.45, 0, {parent: g, seg: 12});
    return g;
  });
  const pipe1 = cyl(0.3, 0.3, 1, 'steel', -4, 0, -0.6, {seg: 12, cast: false});

  // ── оползень со стены кратера
  const slideR = Array.from({length: 8}, (_, i) => add(blob(1.2 + (i % 3) * 0.4, 500 + i, 0.3, 1.4, 1.2, 0.8, 1), 'basalt', 0, 0, 0, {}));

  // ── облако газа (тяжелее воздуха — стекает по долине)
  const gasMat = new THREE.MeshStandardMaterial({color: '#e2e8e6', emissive: '#7d8684', transparent: true, opacity: 0.24, roughness: 1, depthWrite: false});
  const GR = rnd(77), NG = 56, gas = Array.from({length: NG}, (_, i) => {
    const m = new THREE.Mesh(blob(1, 600 + i, 0.18, 1.2, 1.5, 0.42, 1.3, 2), gasMat); m.renderOrder = 10; m.visible = false; scene.add(m);
    const s = i / NG; let x, z, y;
    if (s < 0.3) { const a = Math.PI * (1.05 + 0.9 * GR()), r = 0.15 + 0.7 * Math.sqrt(GR()); x = Math.cos(a) * A * r; z = Math.min(-1.5, Math.sin(a) * B * r); y = 1.4 + GR() * 2.2; }
    else { const t = (s - 0.3) / 0.7 * 1.1, [vx, vz] = vAt(t), off = (GR() - 0.5) * (5 + 3 * t); x = vx - VD[1] * off; z = vz + VD[0] * off; y = S(x, z) + 1.3 + GR() * 1.8; }
    m.userData = {s, x, y: y - 0.4, z, k: s < 0.3 ? 2.4 + GR() * 1.4 : 1.5 + GR() * 0.9, ph: GR() * 6};
    return m;
  });

  // ── деревня в долине, деревья, облака
  const VR = rnd(13);
  for (const t of [0.42, 0.5, 0.58, 0.66, 0.75, 0.84, 0.92]) {
    const [vx, vz] = vAt(t), off = (VR() < 0.5 ? -1 : 1) * (2.2 + VR() * 1.5), x = vx - VD[1] * off, z = vz + VD[0] * off;
    const g = new THREE.Group(); g.position.set(x, S(x, z) - 0.15, z); g.scale.setScalar(0.42); g.rotation.y = -Math.atan2(VD[1], VD[0]) + (off > 0 ? Math.PI / 2 : -Math.PI / 2) + (VR() - 0.5) * 0.4; scene.add(g);
    house(K, 0, -2, 2, {parent: g, w: 4.4});
  }
  const TR = rnd(5);
  for (let i = 0; i < 46; i++) {
    const x = (TR() - 0.5) * 110, z = -2.5 - TR() * 60, r = rr(x, z), v = valley(x, z);
    if (r < 1.45 || (v.t > -0.1 && v.dist < 5.5 && v.t < 1.2)) continue;
    K.tree(x, S(x, z) - 0.05, z, 1.8 + TR() * 1.2, 1.0 + TR() * 0.5, i * 7 + 3);
  }
  const clouds = [cloud(sky, -18, 26, -60, 3.0, 61), cloud(sky, 14, 30, -80, 3.6, 62), cloud(sky, 34, 22, -50, 2.2, 63), cloud(sky, -40, 28, -90, 3.8, 64)];

  const cW = new THREE.Color('#4f9fd4'), cRust = new THREE.Color('#b85a26'), cMud = new THREE.Color('#7f8a5c'), cFoam = new THREE.Color('#eef6fb'), tw = new THREE.Color(), tb = new THREE.Color();
  const upC = new THREE.Color('#5aa6d6'), loC = new THREE.Color('#1f5a80'), rustUp = new THREE.Color('#a8683e'), rustLo = new THREE.Color('#6e3e24');
  const surf = (x, z, e, t) => { const d = Math.hypot(x, z + 4); return e * (1.4 * Math.exp(-d * d / 18) + 0.35 * Math.sin(d * 0.9 - t * 4) * Math.exp(-d / 9)); };
  const animate = (q) => {
    const t = q.t, e = q.erupt ?? 0, rust = q.rust ?? 0, boil = q.boil ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.25 + 0.06 * i); });
    tw.copy(cW).lerp(cMud, Math.min(1, rust * 2)).lerp(cRust, Math.max(0, rust * 2 - 1));
    for (let i = 0; i <= NR; i++) for (let j = 0; j <= NA; j++) {
      const rho = (i / NR) ** 1.2, th = Math.PI + Math.PI * j / NA, x = Math.cos(th) * A * 1.07 * rho, z = Math.min(0, Math.sin(th) * B * 1.07 * rho), k = (i * (NA + 1) + j) * 3;
      wP[k] = x; wP[k + 1] = surf(x, z, e, t); wP[k + 2] = z;
      const d = Math.hypot(x, z + 4), f = e * Math.max(0, 1 - d / 9) * (0.6 + 0.4 * Math.sin(d * 2 - t * 5));
      tb.copy(tw).lerp(cFoam, Math.max(0, f) * 0.8); tb.toArray(wC, k);
    }
    wG.attributes.position.needsUpdate = true; wG.attributes.color.needsUpdate = true; wG.computeVertexNormals();
    wUp.set((x) => 0.02 + surf(x, 0, e, t), (x) => Math.max(CHEM, Sb[Math.round((x + A) / 0.2)]));
    upMat.color.copy(upC).lerp(rustUp, rust * 0.6);
    loMat.color.copy(loC).lerp(upC, boil * 0.6).lerp(rustLo, rust * 0.5);

    bigJet(e * 11, t);
    // пузыри по трещинам
    const sp = q.seep ?? 0;
    seepB.forEach((m, i) => {
      const c = CRACKS[i % 3], u = ((t * 0.3 + i / seepB.length * 3) % 1 + 1) % 1, f = u * (c.length - 1), si = Math.min(c.length - 2, Math.floor(f)), w = f - si;
      m.visible = sp > 0.05; m.position.set(lerp(c[si][0], c[si + 1][0], w), lerp(c[si][1], c[si + 1][1], w), 0.09); m.scale.setScalar(0.9 * sp);
    });
    // растворённый газ
    const sat = q.sat ?? 0;
    dots.forEach((m, i) => {
      const d = m.userData; if (i / dots.length >= sat) { m.visible = false; return; }
      const u = sm((boil - d.d) / 0.45);
      if (u >= 0.99) { m.visible = false; return; }
      m.visible = true;
      const y = lerp(d.y, 0.2, u * u), x = lerp(d.x, d.x * 0.45, u) + 0.12 * Math.sin(t * 2 + d.o * 9) * (1 - u);
      m.position.set(x, y, 0.07); m.scale.setScalar(d.s * (1 + 2.6 * u));
    });
    // оползень
    const sl = q.slide ?? 0;
    slideR.forEach((m, i) => {
      const u = sm((sl - i * 0.05) / 0.6), x0 = -15.5 - (i % 3) * 0.8, z0 = -4.5 - (i % 4) * 0.9;
      m.visible = sl > 0.01; m.position.set(lerp(x0, x0 + 4.5, u), lerp(5.2 + (i % 2), -3.5, u * u), z0); m.rotation.set(u * 3 + i, i, u * 2);
    });
    // трубы
    const pp = q.pipe ?? 0, fl = q.flow ?? 0, n2 = q.f2 ?? 0, n3 = q.f3 ?? 0;
    rafts[0].visible = pp > 0.01 || (q.fount ?? 0) > 0; rafts[1].visible = n2 > 0.01; rafts[2].visible = n3 > 0.01;
    rafts.forEach((g, i) => { g.position.y = 0.05 + 0.05 * Math.sin(t * 1.4 + i); });
    const pl = 0.3 + pp * 18.5; pipe1.visible = rafts[0].visible; pipe1.scale.y = pl; pipe1.position.y = 0.3 - pl / 2;
    pipeB.forEach((m, i) => { const u = ((t * 0.7 + i / pipeB.length) % 1 + 1) % 1; m.visible = fl > 0.05 && u * 12 < fl * 12 + 0.01; m.position.set(-4 + 0.08 * Math.sin(i * 3 + t * 3), lerp(-12, 0, u), -0.1); m.scale.setScalar(0.35 + u * 0.9); });
    j1(4 * (q.fount ?? 0), t); j2(4 * n2, t); j3(4 * n3, t);
    // газ
    const g = q.gas ?? 0;
    gas.forEach((m) => {
      const d = m.userData, k = sm((g - d.s * 0.85) / 0.15) * (d.s < 0.3 ? 1 - 0.85 * sm((g - 0.55) / 0.35) : 1);
      m.visible = k > 0.01; if (!m.visible) return;
      m.position.set(d.x + 0.3 * Math.sin(t * 0.4 + d.ph), d.y + 0.2 * Math.sin(t * 0.5 + d.ph), d.z); m.scale.setScalar(d.k * k); m.rotation.y = d.ph + t * 0.05;
    });
    // окна гаснут
    const dk = q.dark ?? 0; K.wins.forEach((m) => { m.userData.base = 0.9 * (1 - dk); });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
