// @ts-nocheck
// Мир «Мост из травы» (27.12, «Энциклопедия!», Ф2). 1 ед. = 1 м (на лужайке — крупно). Видно одно место — q.loc.
// 0 — каньон: река вдоль z, мост вдоль x (x −15…15, z = 0), вода y = −17.
//     q: o — старый мост есть (0/1), fo — секунды падения старого (расчёт цепи заранее), nc — новые канаты ползут 0..1, nt — натянуты 0..1,
//        nl — оплётка от краёв к середине 0..1, na — новый мост стареет и провисает 0..1, br — секунды обрыва посередине, steel — стальной мост рядом, sw — качка
// 1 — лужайка с крупными станциями вдоль x: −16 травинка (sn), −8 камень: wa вода, hit удары 0..3, tw скрутка; 0 бухты (co); 8 натяжение (pu); 17 канат (bf)
// 2 — машина висит на канате (li — подъём 0..1)
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 0.6;
export const SKYFOLLOW = true;
const cl = (x) => Math.min(1, Math.max(0, x)), PI2 = Math.PI * 2;
const HW = 15, WAT = -17;
const cx = (z) => 6 * Math.sin(z * 0.05) * sm((Math.abs(z) - 10) / 26);
const hf = (z) => HW + 2.2 * (vnoise(z * 0.12, 5, 1) - 0.3) * sm((Math.abs(z) - 5) / 8);
export function S(x, z) {
  const d = Math.abs(x - cx(z)), h = hf(z);
  if (d >= h) { const e = d - h; return 0.05 * e * sm(e / 6) + 30 * sm((e - 16) / 70) * (0.5 + 0.9 * vnoise(x * 0.03, 2, z * 0.03)) + 0.25 * (vnoise(x * 0.4, 1, z * 0.4) - 0.5) * sm((e - 4) / 4); }
  const t = (h - d) / (h - 6.8), n = vnoise(x * 0.25, 7, z * 0.22) - 0.5;
  if (t >= 1) return -18.6;
  const st = t * 5, f = Math.floor(st), ter = (f + sm((st - f) * 1.5)) / 5;
  return -18.6 * cl(lerp(t, ter, 0.65) + 0.1 * n * sm(t * 6) * sm((1 - t) * 6));
}

// ── расчёт цепи: обрыв по краям (kind 'cut') или посередине ('mid'); кадры по 1/30 с
const N = 48;
const parab = (u, sag) => [lerp(-HW, HW, u), 0.35 - sag * 4 * u * (1 - u)];
function simulate(kind, sag, secs) {
  const X = [], O = [], z = new Float32Array(N + 1), L = [];
  for (let i = 0; i <= N; i++) { const p = parab(i / N, sag); X.push([...p]); O.push([...p]); }
  for (let i = 0; i < N; i++) L.push(Math.hypot(X[i + 1][0] - X[i][0], X[i + 1][1] - X[i][1]));
  const mid = N / 2, F = [], dt = 1 / 240; let hit = -1;
  for (let k = 0; k <= secs * 240; k++) {
    if (k % 8 === 0) F.push(X.map((p, i) => [p[0], p[1], z[i]]));
    const t = k * dt;
    const pinL = kind === 'mid', pinR = kind === 'mid' || t < 0.55;
    for (let i = 0; i <= N; i++) {
      const p = X[i], o = O[i], wet = p[1] <= WAT + 0.25, dm = wet ? 0.965 : 0.9985;
      const vx = (p[0] - o[0]) * dm, vy = (p[1] - o[1]) * dm; o[0] = p[0]; o[1] = p[1];
      p[0] += vx; p[1] += vy - 9.8 * dt * dt * (wet ? 0 : 1);
      if (wet) { if (hit < 0) hit = t; z[i] += 1.9 * dt; }
    }
    for (let it = 0; it < 40; it++) {
      for (let i = 0; i < N; i++) {
        if (kind === 'mid' && i === mid) continue;
        const a = X[i], b = X[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1e-6, e = (d - L[i]) / d / 2;
        a[0] += dx * e; a[1] += dy * e; b[0] -= dx * e; b[1] -= dy * e;
      }
      if (pinL) { const p = parab(0, sag); X[0][0] = p[0]; X[0][1] = p[1]; }
      if (pinR) { const p = parab(1, sag); X[N][0] = p[0]; X[N][1] = p[1]; }
    }
    for (let i = 0; i <= N; i++) { const p = X[i]; const g = Math.max(S(p[0], 0) + 0.3, WAT + 0.12); if (p[1] < g) { const deep = g - p[1]; if (g > WAT + 0.3 && deep > 0.05) { p[0] += (p[0] < 0 ? 1 : -1) * Math.min(0.06, deep * 0.4); O[i][0] = p[0]; } p[1] += Math.min(deep, 0.2); O[i][1] = lerp(O[i][1], p[1], 0.6); } }
  }
  // выровнять z вдоль цепи
  for (const f of F) for (let r = 0; r < 6; r++) for (let i = 1; i < N; i++) f[i][2] = (f[i - 1][2] + f[i][2] + f[i + 1][2]) / 3;
  return {F, hit};
}

export const T = {
  brg: [-2, -2.4, 0.6], grass: [-18.6, 1.0, 9.0], fl: [-3, -2.0, 0.5], rail: [2, -0.9, 0.8], rope: [17, 2.3, 0.6], cords: [18.3, 3.1, 0.3], car: [0, 5.5, 1], steel: [3, 0.6, -30],
};
export const CAMS = {
  h0: {pos: [22, 9, 37], look: [0, -5, 0], fov: 52}, h1: {pos: [18, 4.5, 36], look: [0, -9.5, 2], fov: 52}, h2: {pos: [16, 2, 38], look: [0, -12, 5], fov: 52},
  g0: {pos: [-9.5, 4.2, 24], look: [-6, -2.2, 0], fov: 46}, g1: {pos: [-14.4, 2.3, 14.4], look: [-18.8, 0.75, 8.4], fov: 42},
  a0: {pos: [-15.2, 3.4, 10.5], look: [-16, 2.0, 0], fov: 38}, a1: {pos: [-15.6, 3.2, 9], look: [-16, 1.9, 0], fov: 38},
  p0: {pos: [-6.6, 4.4, 9.6], look: [-8, 1.55, 0], fov: 38}, p1: {pos: [-7.4, 3.5, 8.2], look: [-8, 1.6, 0], fov: 38},
  k0: {pos: [1.6, 5.4, 14], look: [0, 1.5, -1], fov: 40}, u0: {pos: [8.8, 3.6, 10.5], look: [8, 2.0, 0], fov: 38}, u1: {pos: [8.4, 3.2, 9.2], look: [8, 2.0, 0], fov: 38},
  r0: {pos: [18.6, 5.0, 13.5], look: [17, 2.0, 0], fov: 38}, r1: {pos: [16.9, 4.3, 12.5], look: [17.2, 2.2, 0], fov: 38},
  c0: {pos: [8, 3.4, 21], look: [0, 5.4, 0], fov: 44}, c1: {pos: [5, 2.6, 19], look: [0, 5.7, 0], fov: 44},
  n0: {pos: [19, 6.5, 24], look: [2, -2.4, 0], fov: 48}, n1: {pos: [11, 5.2, 26], look: [0, -3.2, 0], fov: 48},
  d1: {pos: [10, 4.5, 28], look: [0, -8, 1], fov: 50}, w1: {pos: [8, 3.6, 24], look: [0, -2.6, 0], fov: 46},
  y1: {pos: [6, 1.5, 30], look: [0, -4.6, 0], fov: 50}, y2: {pos: [4, 2.5, 34], look: [0, -7, 0], fov: 50},
  s0: {pos: [22, 15, 36], look: [0, -3.4, -12], fov: 48}, s1: {pos: [18, 11, 34], look: [0, -3.6, -10], fov: 48},
  v0: {pos: [16.6, 2.3, 0], look: [2, -2.6, 0], fov: 58}, v1: {pos: [13.8, 1.75, 0], look: [0, -3.0, 0], fov: 58},
  cover: {pos: [16, 5.5, 25], look: [0.5, -4.2, 0], fov: 48},
};

export function build(scene, sky) {
  const K = makeKit(scene, {rockA: '#b98a62', ab: '#b3a48e', ab2: '#998b78', jug: '#b8623c', stoneR: '#8b8c96', beam: '#7a5638', steel: '#6d8aa3', steelD: '#4f6980', carB: '#c8483a', tussD: '#a59a4a', foam: '#eaf6f4', arrow: '#f07a3c', arrowB: '#4f8fe8'});
  const {add, box, cyl, cloud, blob, M} = K;
  const sun = scene.children.find((o) => o.isDirectionalLight && o.castShadow);
  if (sun) { const c = sun.shadow.camera; c.left = -36; c.right = 36; c.top = 36; c.bottom = -36; c.near = 1; c.far = 160; c.updateProjectionMatrix(); sun.shadow.mapSize.set(4096, 4096); sun.shadow.normalBias = 0.06; }
  const G = [0, 1, 2].map(() => { const g = new THREE.Group(); scene.add(g); return g; }), BACK = new THREE.Group(); scene.add(BACK);
  const C3 = (h) => new THREE.Color(h), tc = new THREE.Color(), o4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), e3 = new THREE.Euler();
  const VM = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1});
  const put = (im, i, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => im.setMatrixAt(i, o4.compose(v3.set(x, y, z), qt.setFromEuler(e3.set(rx, ry, rz)), s3.set(sx, sy, sz)));
  const inst = (parent, geo, material, n, cast = true) => { const im = new THREE.InstancedMesh(geo, material, n); im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false; parent.add(im); return im; };
  const grid = (parent, x0, x1, z0, z1, st, y, col) => {
    const nx = Math.round((x1 - x0) / st), nz = Math.round((z0 - z1) / st), P = [], Cc = [];
    const V = (i, j) => { let x = lerp(x0, x1, i / nx), z = lerp(z0, z1, j / nz); if (i && j && i < nx && j < nz) { x += (hash3(i, j, 1) - 0.5) * st * 0.4; z += (hash3(i, j, 2) - 0.5) * st * 0.4; } return [x, y(x, z), z]; };
    const R = []; for (let j = 0; j <= nz; j++) { R.push([]); for (let i = 0; i <= nx; i++) R[j].push(V(i, j)); }
    const tri = (a, b, c) => { P.push(...a, ...b, ...c); const k = col((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3); for (let q = 0; q < 3; q++) Cc.push(k.r, k.g, k.b); };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { tri(R[j][i], R[j][i + 1], R[j + 1][i]); tri(R[j][i + 1], R[j + 1][i + 1], R[j + 1][i]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, VM); m.receiveShadow = true; parent.add(m); return m;
  };
  const cg = new THREE.Group(); sky.add(cg);
  [[-60, 62, -200, 7, 3], [36, 78, -220, 8, 11], [92, 58, -200, 6, 21], [-14, 98, -230, 6, 31]].forEach((c) => cloud(cg, ...c));

  // ── кочка ичу: пучок изогнутых травинок одной геометрией
  const tuss = (n, seed, h) => {
    const P = [], r = rnd(seed);
    for (let i = 0; i < n; i++) {
      const a = r() * PI2, le = 0.25 + r() * 0.75, H = h * (0.65 + r() * 0.5), w = 0.026 + r() * 0.012, dx = Math.cos(a), dz = Math.sin(a), px = -dz * w, pz = dx * w, b = r() * 0.12;
      const pt = (t) => [dx * (b + le * 0.75 * h * t * t), H * (t - 0.18 * t * t * le), dz * (b + le * 0.75 * h * t * t)];
      for (let k = 0; k < 4; k++) { const A = pt(k / 4), B = pt((k + 1) / 4), wa = 1 - k / 4, wb = 1 - (k + 1) / 4;
        const q = [[A[0] - px * wa, A[1], A[2] - pz * wa], [A[0] + px * wa, A[1], A[2] + pz * wa], [B[0] + px * wb, B[1], B[2] + pz * wb], [B[0] - px * wb, B[1], B[2] - pz * wb]];
        P.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
    const nn = g.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0.1, 0.95, 0.3); return g;
  };
  const tM = new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 1, side: THREE.DoubleSide, depthWrite: false}); // без записи глубины — без карандашных линий на каждой травинке
  const tG = [tuss(34, 3, 1), tuss(30, 9, 1)], bigG = tuss(130, 5, 1.0), TC = ['#ecd678', '#dcc25c', '#cfc766', '#f3e294', '#bcbf62'];
  const field = (parent, n, seed, place) => { const r = rnd(seed), a = [[], []]; for (let i = 0; i < n; i++) { const p = place(r, i); if (p) a[i % 2].push([...p, r() * 6]); }
    a.forEach((L, k) => { const im = inst(parent, tG[k], tM, L.length, false); im.userData.noLine = true; im.renderOrder = 3; L.forEach((p, i) => { put(im, i, p[0], p[1] - 0.04, p[2], p[3], p[3], p[3], 0, p[4], 0); im.setColorAt(i, tc.set(TC[(i * 7 + k) % 5])); }); }); };
  const bigs = (parent, L) => { const im = inst(parent, bigG, tM, L.length, true); im.userData.noLine = true; im.renderOrder = 3; L.forEach((p, i) => { put(im, i, p[0], p[1] - 0.05, p[2], p[3], p[3], p[3], 0, i * 2.1, 0); im.setColorAt(i, tc.set(TC[i % 5])); }); };

  // ── дальние горы со снегом
  const peaks = (parent, z0, base, H, seed, snow) => grid(parent, -260, 260, z0, z0 - 80, 9, (x, z) => { const k = Math.sin(cl((z0 - z) / 80) * Math.PI); return base + H * k * (0.35 + 0.95 * vnoise(x * 0.018 + seed, 3, z * 0.02 + seed)) + 5 * k * vnoise(x * 0.09, seed, z * 0.09); },
    (x, y, z) => (y > snow + 7 * vnoise(x * 0.07, 1, z * 0.07) ? tc.set('#f4f6fa') : tc.set('#8d86a0').lerp(C3('#a89a92'), vnoise(x * 0.05, 4, z * 0.05)))).receiveShadow = false;

  // ═════ 0 — каньон
  const L0 = G[0], band = ['#c08a5c', '#a8704c', '#d0a272', '#b67f58', '#94664c', '#c7986a'].map(C3);
  grid(L0, -96, 96, 62, -150, 1.6, S, (x, y, z) => {
    const d = Math.abs(x - cx(z)) - hf(z);
    if (d > -0.4) return tc.set('#d6c26c').lerp(C3('#a3b463'), vnoise(x * 0.12, 1, z * 0.12)).lerp(C3('#b08d64'), 0.5 * sm(vnoise(x * 0.05, 9, z * 0.05) * 2 - 0.9) + 0.4 * sm((y - 14) / 16));
    if (y < -16.4) return tc.set('#9c8f7c');
    return tc.copy(band[Math.floor((y + 40 + 1.4 * vnoise(x * 0.12, 2, z * 0.12)) / 1.7) % 6]).lerp(C3('#8d9a56'), hash3(x * 3, y * 3, z) > 0.86 ? 0.55 : 0);
  }).castShadow = true;
  peaks(L0, -140, -22, 74, 30, 32);
  // вода и бегущая пена
  { const P = [], I = [], n = 110; for (let j = 0; j <= n; j++) { const z = lerp(62, -150, j / n); P.push(cx(z) - 9, WAT, z, cx(z) + 9, WAT, z); } for (let j = 0; j < n; j++) { const a = j * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = add(g, 'x', 0, 0, 0, {parent: L0, cast: false, material: new THREE.MeshStandardMaterial({color: '#3f9c9a', roughness: 0.35})}); m.renderOrder = 1; }
  const FN = 90, foam = inst(L0, blob(1, 4, 0.2, 1.4, 1, 0.25, 1, 0), M('foam'), FN, false), FO = []; { const r = rnd(4); for (let i = 0; i < FN; i++) FO.push([r() * 2 - 1, r() * 120, 0.12 + r() * 0.2, 0.7 + r() * 1.3]); }
  { const r = rnd(12), im = inst(L0, blob(1, 8, 0.28, 1.5, 1.2, 0.8, 1, 0), VM.clone(), 130); im.material.vertexColors = false; let n = 0;
    for (let i = 0; i < 130; i++) { const z = 34 - r() * 110, s = r() < 0.5 ? -1 : 1, d = 5.6 + r() * 2.6, sc = 0.4 + r() * 1.25; const x = cx(z) + s * d; if (Math.abs(z) < 3 && sc > 0.9) continue; put(im, n, x, Math.max(S(x, z), -17.4) + 0.1, z, sc, sc, sc, r() * 3, r() * 3, 0); im.setColorAt(n++, tc.set(['#a58f78', '#8d8078', '#b89f80'][i % 3])); } im.count = n; }
  field(L0, 1500, 21, (r) => { const z = 40 - r() * 95, s = r() < 0.5 ? -1 : 1, e = 0.8 + r() * r() * 34, x = cx(z) + s * (hf(z) + e); if (Math.abs(z) < 2.6 && e < 9) return null; return [x, S(x, z), z, 0.55 + r() * 0.65]; });
  field(L0, 260, 22, (r) => { const z = 34 - r() * 70, s = r() < 0.5 ? -1 : 1, x = cx(z) + s * (8.5 + r() * 6); if (Math.abs(z) < 2) return null; return [x, S(x, z), z, 0.5 + r() * 0.4]; });
  bigs(L0, [[-18.8, S(-18.8, 8.4), 8.4, 1.5], [-20.4, S(-20.4, 9.6), 9.6, 1.25], [-17.4, S(-17.4, 10.6), 10.6, 0.95], [-20.6, S(-20.6, 6.4), 6.4, 1.35], [-18.2, S(-18.2, 6.0), 6.0, 1.1], [-16.9, S(-16.9, 11.9), 11.9, 0.8]]);
  // каменные устои с балкой, стопки камня, обрезки канатов на балке
  for (const s of [-1, 1]) {
    const r = rnd(40 + s); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) for (const zz of [-1, 0, 1]) box(1.0 + r() * 0.12, 0.62, 1.16, (i + j + zz) % 2 ? 'ab' : 'ab2', s * (15.35 + i * 1.04 + (j % 2) * 0.1), -1.75 + j * 0.6 - (r() * 0.03), zz * 1.2, {parent: L0, r: 0.1});
    for (const zz of [-1.35, 1.35]) for (let j = 0; j < 3; j++) box(1.3 - j * 0.12, 0.5, 0.85 - j * 0.08, j % 2 ? 'ab' : 'ab2', s * 16.1, 0.6 + j * 0.48, zz, {parent: L0, r: 0.1});
    cyl(0.16, 0.16, 3.4, 'beam', s * 17.6, 0.72, 0, {parent: L0, seg: 8, rot: [Math.PI / 2, 0, 0]});
  }

  // ── гибкая труба с жгутом (витой цвет)
  const ropeCol = ['#dcc668', '#c4a94a', '#b0a34c', '#e6d58a'].map(C3);
  const tube = (parent, n, rs, o = {}) => {
    const g = new THREE.BufferGeometry(), P = new Float32Array((n + 1) * (rs + 1) * 3), C = new Float32Array(P.length), I = [], pal = o.pal ?? ropeCol, tw = o.tw ?? 0;
    for (let i = 0; i <= n; i++) for (let k = 0; k <= rs; k++) { const c = tw ? pal[(Math.floor((k / rs) * 3 + i * tw + 30) % 3)] : pal[(o.ci ?? 0) % pal.length]; C.set([c.r, c.g, c.b], (i * (rs + 1) + k) * 3); }
    for (let i = 0; i < n; i++) for (let k = 0; k < rs; k++) { const a = i * (rs + 1) + k, b = a + 1, c = a + rs + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(I);
    const m = new THREE.Mesh(g, o.mat ?? new THREE.MeshStandardMaterial({vertexColors: true, roughness: 1, side: THREE.DoubleSide})); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; parent.add(m);
    const A = new THREE.Vector3(), B = new THREE.Vector3(), t = new THREE.Vector3(), nn = new THREE.Vector3(), bb = new THREE.Vector3(), ref = new THREE.Vector3(...(o.ref ?? [0, 0, 1]));
    const set = (fn, rad) => {
      const pts = []; for (let i = 0; i <= n; i++) pts.push(fn(i / n));
      for (let i = 0; i <= n; i++) {
        A.set(...pts[Math.max(0, i - 1)]); B.set(...pts[Math.min(n, i + 1)]); t.subVectors(B, A).normalize(); nn.crossVectors(ref, t).normalize(); bb.crossVectors(t, nn);
        const R = typeof rad === 'function' ? rad(i / n) : rad, p = pts[i];
        for (let k = 0; k <= rs; k++) { const a = (k / rs) * PI2, c = Math.cos(a) * R, s = Math.sin(a) * R, q = (i * (rs + 1) + k) * 3; P[q] = p[0] + nn.x * c + bb.x * s; P[q + 1] = p[1] + nn.y * c + bb.y * s; P[q + 2] = p[2] + nn.z * c + bb.z * s; }
      }
      g.attributes.position.needsUpdate = true; g.computeVertexNormals();
    };
    return {m, set};
  };
  // короткие остатки канатов на устоях (держат мост, видны всегда)
  const FLZ = [-0.45, -0.15, 0.15, 0.45], RZ = 0.78, RH = 1.12;
  for (const s of [-1, 1]) for (const z of [...FLZ, -RZ, RZ]) { const up = Math.abs(z) === RZ, t = tube(L0, 10, 6, {tw: 0.7}); t.set((u) => { const x = s * lerp(HW + 0.15, 17.7, u), y0 = 0.35 + (up ? RH : 0); return [x, lerp(y0, 0.92, sm(u)) + (up ? 0.25 * Math.sin(u * Math.PI) : 0), z]; }, 0.105); }

  // ── мост
  const NM = 116, NL = 58;
  const mkBridge = () => {
    const g = new THREE.Group(); L0.add(g);
    const rm = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 1, side: THREE.DoubleSide}), sm_ = new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 1, flatShading: true});
    // две половины каждого каната: при обрыве посередине они расходятся
    const cab = [...FLZ, -RZ, RZ].map((z) => ({z, up: Math.abs(z) === RZ, h: [0, 1].map(() => tube(g, 40, 6, {tw: 0.55, mat: rm}))}));
    const mats = inst(g, new THREE.BoxGeometry(0.2, 0.07, 1.28), sm_, NM), lac = inst(g, new THREE.CylinderGeometry(0.03, 0.03, 1, 5), sm_, NL * 4);
    for (let i = 0; i < NM; i++) mats.setColorAt(i, tc.set(['#b48a55', '#c8a566', '#a57c4c', '#d2b878'][Math.floor(hash3(i, 3, 1) * 4)]));
    for (let i = 0; i < NL * 4; i++) lac.setColorAt(i, tc.set(['#d8c26a', '#c2a84e', '#e0cf86'][i % 3]));
    const a3 = new THREE.Vector3(), b3 = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), d3 = new THREE.Vector3();
    // pt(u) → [x,y,z]; c0..c1 — видимая длина канатов; lace — оплётка; rh — высота перил; age — серость; split — разрыв
    return {g, set(pt, {c1 = 1, lace = 1, rh = 1, age = 0, split = false}) {
      const e = 0.004, fr = (u) => { const a = split && u >= 0.5 ? Math.max(0.5001, u - e) : Math.max(0, u - e), b = split && u < 0.5 ? Math.min(0.4999, u + e) : Math.min(1, u + e); const p = pt(a), q = pt(b), dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; };
      const P = (u, z, h) => { const c = pt(u), n = fr(u); return [c[0] + n[0] * h, c[1] + n[1] * h, c[2] + z]; };
      rm.color.setRGB(1, 1, 1).lerp(tc.set('#a39c90'), age); sm_.color.setRGB(1, 1, 1).lerp(tc.set('#9d9890'), age);
      const H = RH * rh;
      cab.forEach((c) => c.h.forEach((t, k) => { const u0 = k * 0.5, u1 = Math.min(c1, k ? 1 : split ? 0.4999 : 0.5), ua = k && split ? 0.5001 : u0; t.m.visible = u1 - ua > 0.01; if (t.m.visible) t.set((s) => { const u = lerp(ua, u1, s); return P(u, c.z, c.up ? H : 0); }, 0.105); }));
      const on = (u) => { const d = Math.min(u, 1 - u) * 2; return sm((lace * 1.04 - d) / 0.04); };
      for (let i = 0; i < NM; i++) { const u = (i + 0.5) / NM, k = on(u), n = fr(u), p = P(u, 0, 0.14); const a = Math.atan2(-n[0], n[1]); put(mats, i, p[0], p[1], p[2], k || 1e-4, k || 1e-4, k || 1e-4, 0, 0, a); }
      mats.instanceMatrix.needsUpdate = true; mats.visible = lace > 0.001;
      let w = 0; for (const s of [-1, 1]) for (let i = 0; i < NL; i++) for (let j = 0; j < 2; j++) { const u0 = (i + 0.5 * j) / NL, u1 = (i + 0.5 * (j + 1)) / NL, um = (u0 + u1) / 2, k = split && (u0 < 0.5) !== (u1 < 0.5) ? 0 : on(um);
        a3.set(...P(u0, j ? s * RZ : s * 0.55, j ? H : 0)); b3.set(...P(u1, j ? s * 0.55 : s * RZ, j ? 0 : H)); d3.subVectors(b3, a3); const l = d3.length(); a3.lerp(b3, 0.5); lac.setMatrixAt(w++, o4.compose(a3, qt.setFromUnitVectors(Y, d3.multiplyScalar(1 / (l || 1))), s3.set(k || 1e-4, l * k || 1e-4, k || 1e-4))); }
      lac.instanceMatrix.needsUpdate = true; lac.visible = lace > 0.001;
    }};
  };
  const OLD = mkBridge(), NEW = mkBridge(), SAGO = 3.6, SAGN = 2.4, SAGB = 4.6;
  const cut = simulate('cut', SAGO, 6.5), mid = simulate('mid', SAGB, 6);
  const simPt = (R, t, split) => { const f = Math.min(R.F.length - 1.001, Math.max(0, t * 30)), i = Math.floor(f), k = f - i, A = R.F[i], B = R.F[i + 1]; const at = (j) => [0, 1, 2].map((c) => lerp(A[j][c], B[j][c], k));
    return (u) => { const x = cl(u) * N; let j = Math.min(N - 1, Math.floor(x)), w = x - j; if (split && j === N / 2) { const a = at(j + 1), b = at(j + 2); const w2 = w - 1; return a.map((v, c) => v + (b[c] - v) * w2); } const a = at(j), b = at(j + 1); return a.map((v, c) => lerp(v, b[c], w)); }; };
  // брызги от упавшего моста
  const SPN = 70, spl = inst(L0, blob(1, 3, 0.2, 1.4, 1, 1, 1, 0), M('foam'), SPN, false), SPR = []; { const r = rnd(77); for (let i = 0; i < SPN; i++) SPR.push([lerp(-6, 6, r()), (r() - 0.5) * 2.4, 3 + r() * 5.5, 0.08 + r() * 0.16, r() * 1.0, (r() - 0.5) * 2.4]); }

  // ── стальной мост выше по течению
  const STL = new THREE.Group(); L0.add(STL);
  { const z = -30, w = hf(z) + 3, x0 = cx(z); STL.position.set(x0, 0.4, z); box(2 * w, 0.35, 3.4, 'steelD', 0, 0, 0, {parent: STL}); box(2 * w - 0.2, 0.12, 2.9, 'asphalt', 0, 0.25, 0, {parent: STL, cast: false});
    for (const s of [-1, 1]) { box(2 * w, 0.28, 0.24, 'steel', 0, 2.5, s * 1.7, {parent: STL}); const n = 12, st = (2 * w) / n; for (let i = 0; i <= n; i++) { box(0.2, 2.4, 0.2, 'steel', -w + i * st, 1.3, s * 1.7, {parent: STL}); if (i < n) box(Math.hypot(st, 2.3), 0.15, 0.15, 'steel', -w + (i + 0.5) * st, 1.35, s * 1.7, {parent: STL, rot: [0, 0, (i % 2 ? 1 : -1) * Math.atan2(2.3, st)]}); } }
    for (const s of [-1, 1]) box(4, 3, 5, 'concrete', s * (w - 0.6), -1.7, 0, {parent: STL, r: 0.1}); }

  // ═════ 1 и 2 — лужайка у гор
  const gy = (x, z) => 0.12 * (vnoise(x * 0.5, 1, z * 0.5) - 0.5) + 7 * sm((-z - 30) / 60) * (0.35 + 0.8 * vnoise(x * 0.03, 3, z * 0.03));
  grid(BACK, -110, 110, 30, -120, 2.2, gy, (x, y, z) => tc.set('#dac873').lerp(C3('#a9b968'), vnoise(x * 0.13, 4, z * 0.13)).lerp(C3('#b89668'), 0.45 * sm((y - 6) / 14)));
  peaks(BACK, -116, -4, 50, 11, 22);
  const L1 = G[1], ST = [-16, -8, 0, 8, 17];
  field(L1, 900, 31, (r) => { const x = -30 + r() * 62, z = 9 - Math.pow(r(), 1.5) * 46; if (z > -3.2 && z < 3.4) return null; if (z >= 3.4) { if (z > 7) return null; return [x, gy(x, z), z, 0.4 + r() * 0.4]; } return [x, gy(x, z), z, 0.7 + r() * 0.8]; });
  { const r = rnd(9), im = inst(L1, blob(1, 5, 0.25, 1.4, 1.2, 0.6, 1, 0), new THREE.MeshStandardMaterial({color: '#ffffff', flatShading: true, roughness: 1}), 45); for (let i = 0; i < 45; i++) { const x = -26 + r() * 54, z = 1.7 + r() * 1.1, s = 0.1 + r() * 0.24; put(im, i, x, gy(x, z) + 0.03, z, s, s, s, 0, r() * 3, 0); im.setColorAt(i, tc.set(['#b7a68c', '#9c9388', '#c7b594'][i % 3])); } }

  bigs(L1, Array.from({length: 34}, (_, i) => { const x = -20.5 + i * 1.28 + (hash3(i, 1, 7) - 0.5) * 0.7; return [x, 0, 3.0 + 2.4 * hash3(i, 2, 7), 0.42 + 0.3 * hash3(i, 3, 7)]; }));
  // станция 1: одна травинка между двух колышков
  const s1 = new THREE.Group(); s1.position.set(ST[0], 0, 0); L1.add(s1);
  const peg = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * 1.35, 0, 0); s1.add(g); cyl(0.12, 0.16, 2.9, 'beam', 0, 1.35, 0, {parent: g, seg: 7}); add(blob(0.5, 60 + s, 0.25, 1.4, 1.2, 0.6, 1, 1), 'stoneR', 0, 0.12, 0.05, {parent: g}); for (let k = 0; k < 3; k++) add(new THREE.TorusGeometry(0.15, 0.03, 5, 12), 'rope', 0, 2.22 + k * 0.06, 0, {parent: g, rot: [Math.PI / 2, 0, 0]}); return g; });
  const bl = [0, 1].map((k) => tube(s1, 26, 6, {ci: k ? 0 : 0}));
  bigs(s1, [[-1.1, 0, -2.6, 1.5], [0.9, 0, -3.1, 1.7], [-0.1, 0, -4.2, 1.6], [2.6, 0, -2.4, 1.2], [-2.7, 0, -2.2, 1.3], [-1.1, 0, 2.3, 0.6], [0.8, 0, 2.6, 0.55]]);

  // станция 2: плоский камень, кувшин, булыжник, пучок → шнур
  const s2 = new THREE.Group(); s2.position.set(ST[1], 0, 0); L1.add(s2);
  add(blob(1.9, 14, 0.12, 1.2, 1.25, 0.36, 0.8, 2), 'ab', 0, 0.42, 0, {parent: s2}); box(4.0, 0.16, 1.9, 'ab2', 0, 1.02, 0, {parent: s2, r: 0.07});
  const NB = 30, BL = []; { const r = rnd(15); for (let i = 0; i < NB; i++) BL.push({t: tube(s2, 46, 5, {ci: i, ref: [0, 1, 0]}), a: r() * PI2, r: Math.sqrt(r()), s0: r() * 0.12, s1: 1 - r() * 0.12, w: r()}); }
  const jug = new THREE.Group(); s2.add(jug); { const g = new THREE.LatheGeometry([[0, -0.55], [0.3, -0.5], [0.52, -0.1], [0.42, 0.28], [0.2, 0.46], [0.27, 0.64]].map((p) => new THREE.Vector2(...p)), 12); add(g, 'jug', 0, 0, 0, {parent: jug, mat: {side: THREE.DoubleSide}}); add(new THREE.TorusGeometry(0.2, 0.05, 5, 10, 3.6), 'jug', -0.4, 0.2, 0, {parent: jug, rot: [0, 0, 1.2]}); }
  const DN = 110, drops = inst(s2, blob(1, 3, 0.1, 1.2, 0.8, 1.3, 0.8, 0), new THREE.MeshStandardMaterial({color: '#5ab4e0', roughness: 0.3}), DN, false);
  const cob = add(blob(0.55, 33, 0.14, 1.2, 1.05, 0.95, 0.95, 2), 'stoneR', 0, 3, 0, {parent: s2});

  // станция 3: бухты шнура
  const s3g = new THREE.Group(); s3g.position.set(ST[2], 0, 0); L1.add(s3g);
  const CO = []; { const base = [[-1.2, 0.2], [1.2, 0.1], [0, 1.6], [-2.5, -1.7], [2.5, -1.8], [0, -1.9], [-1.3, -3.8], [1.4, -3.9]];
    const cg_ = (() => { const P = [], C = [], n = 40, rs = 6, V = []; for (let i = 0; i <= n; i++) for (let k = 0; k <= rs; k++) { const a = i / n * PI2, b = k / rs * PI2, R = 0.86 + 0.24 * Math.cos(b); V.push([Math.cos(a) * R, 0.2 * Math.sin(b), Math.sin(a) * R, (Math.floor(k / rs * 3 + i * 0.6 + 9)) % 3]); }
      for (let i = 0; i < n; i++) for (let k = 0; k < rs; k++) { const a = i * (rs + 1) + k, b = a + 1, c = a + rs + 1, d = c + 1; for (const q of [a, b, c, b, d, c]) { P.push(V[q][0], V[q][1], V[q][2]); const cc = ropeCol[V[a][3]]; C.push(cc.r, cc.g, cc.b); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g; })();
    const mt = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 1, side: THREE.DoubleSide}); const H = [8, 7, 4, 10, 9, 12, 13, 12]; let tot = H.reduce((a, b) => a + b), n = 0;
    for (let l = 0; l < 13; l++) for (let b = 0; b < 8; b++) if (l < H[b]) { const m = new THREE.Mesh(cg_, mt); m.castShadow = m.receiveShadow = true; s3g.add(m); CO.push({m, x: base[b][0] + (hash3(l, b, 1) - 0.5) * 0.14, z: base[b][1] + (hash3(l, b, 2) - 0.5) * 0.14, y: 0.24 + l * 0.37, k: n++ / tot, r: hash3(l, b, 3) * 6}); } }

  // станция 4: шнур натягивают — травинки сжимаются
  const s4 = new THREE.Group(); s4.position.set(ST[3], 0, 0); L1.add(s4);
  const PL = []; { const r = rnd(25); for (let p = 0; p < 2; p++) for (let i = 0; i < 13; i++) { const q = i === 0 ? 0 : i < 5 ? 0.45 : 0.95, a = i < 5 ? i * PI2 / 4 : i * PI2 / 8; PL.push({t: tube(s4, 90, 5, {ci: i + p, ref: [0, 1, 0]}), p, q, a}); } }
  const arr = (role) => { const g = new THREE.Group(); s4.add(g); add(new THREE.ConeGeometry(0.34, 0.62, 10), role, 0.62, 0, 0, {parent: g, rot: [0, 0, -Math.PI / 2], mat: {smooth: true}}); cyl(0.14, 0.14, 0.6, role, 0.05, 0, 0, {parent: g, seg: 10, rot: [0, 0, Math.PI / 2]}); return g; };
  const PA = [arr('arrow'), arr('arrow')], SQ = [0, 1, 2, 3].map(() => arr('arrowB'));

  // станция 5: 36 шнуров сходятся в канат
  const s5 = new THREE.Group(); s5.position.set(ST[4], 0, 0); L1.add(s5);
  const BR = []; for (let i = 0; i < 36; i++) { const k = i % 3, j = Math.floor(i / 3), q = j === 0 ? 0 : j < 4 ? 0.5 : 1, a = j < 4 ? j * PI2 / 3 : j * PI2 / 8; BR.push({t: tube(s5, 90, 5, {tw: 0.35, ref: [0, 1, 0]}), k, q, a, i}); }
  for (const x of [-3.9]) { cyl(0.14, 0.18, 3.0, 'beam', x, 1.4, 0, {parent: s5, seg: 7}); add(blob(0.6, 71, 0.25, 1.4, 1.2, 0.6, 1, 1), 'stoneR', x, 0.12, 0.05, {parent: s5}); }
  { cyl(0.12, 0.12, 4.6, 'beam', 4.6, 2.2, 0, {parent: s5, seg: 7}); for (const z of [-0.5, 0.5]) add(blob(0.55, 72 + z, 0.25, 1.4, 1.2, 0.6, 1, 1), 'stoneR', 4.6, 0.12, z, {parent: s5}); }

  // ═════ 2 — машина на канате
  const L2 = G[2];
  field(L2, 700, 51, (r) => { const x = -26 + r() * 52, z = 13 - r() * 46; if (Math.hypot(x, z) < 3.6) return null; const f = z > 3 ? 0.4 : 0.85; return [x, gy(x, z), z, f + r() * 0.5]; });
  for (const s of [-1, 1]) for (const z of [-1, 1]) { const L = Math.hypot(1.7, 2.4, 12), g = cyl(0.17, 0.22, 12.4, 'beam', s * 3.6, 6, z * 1.2, {parent: L2, seg: 8}); g.rotation.set(-z * 0.2, 0, s * 0.07); }
  cyl(0.2, 0.2, 7.6, 'beam', 0, 11.7, 0, {parent: L2, seg: 8, rot: [0, 0, Math.PI / 2]});
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) add(new THREE.TorusGeometry(0.27, 0.06, 5, 12), 'rope', s * (3.05 + k * 0.1), 11.7, 0, {parent: L2, rot: [0, Math.PI / 2, 0]});
  for (let k = 0; k < 4; k++) add(new THREE.TorusGeometry(0.26, 0.1, 6, 14), 'rope', (k - 1.5) * 0.17, 11.7, 0, {parent: L2, rot: [0, Math.PI / 2, 0]});
  const HANG = new THREE.Group(); HANG.position.set(0, 11.6, 0); L2.add(HANG);
  const vr = [0, 1, 2].map((k) => tube(HANG, 60, 6, {tw: 0.5})), sl = [0, 1, 2, 3].map(() => tube(HANG, 4, 5, {tw: 0.5}));
  const CAR = new THREE.Group(); HANG.add(CAR);
  { box(4.3, 0.72, 1.8, 'carB', 0, 0.75, 0, {parent: CAR, r: 0.2}); box(2.5, 0.72, 1.62, 'glassDark', -0.2, 1.42, 0, {parent: CAR, r: 0.2}); box(2.2, 0.12, 1.56, 'carB', -0.2, 1.8, 0, {parent: CAR, r: 0.05}); for (const x of [-0.95, 0.1, 0.95]) box(0.1, 0.7, 1.68, 'carB', x - 0.2, 1.42, 0, {parent: CAR, r: 0.03});
    for (const x of [-1.35, 1.35]) for (const s of [-1, 1]) { cyl(0.4, 0.4, 0.28, 'tyre', x, 0.4, s * 0.84, {parent: CAR, seg: 16, rot: [Math.PI / 2, 0, 0]}); cyl(0.2, 0.2, 0.32, 'metal', x, 0.4, s * 0.84, {parent: CAR, seg: 8, rot: [Math.PI / 2, 0, 0]}); }
    for (const s of [-1, 1]) { box(0.08, 0.2, 0.4, 'lamp', 2.16, 0.85, s * 0.6, {parent: CAR, r: 0.02}); box(0.08, 0.18, 0.36, 'red', -2.16, 0.85, s * 0.62, {parent: CAR, r: 0.02}); } box(4.36, 0.12, 1.84, 'dark', 0, 0.44, 0, {parent: CAR, r: 0.03}); }

  // ── анимация
  const animate = (q) => {
    const t = q.t ?? 0, loc = Math.round(q.loc ?? 0);
    if (scene.fog) { scene.fog.near = 60; scene.fog.far = 380; }
    G.forEach((g, i) => (g.visible = i === loc)); BACK.visible = loc > 0;
    if (loc === 0) {
      STL.visible = (q.steel ?? 0) > 0.5;
      for (let i = 0; i < FN; i++) { const f = FO[i], z = -80 + ((f[1] + t * 3.2) % 120), e = sm((z + 80) / 8) * sm((40 - z) / 8); put(foam, i, cx(z) + f[0] * 5.6, WAT + 0.06, z, f[2] * e + 1e-4, f[2] * e + 1e-4, f[3] * e + 1e-4); } foam.instanceMatrix.needsUpdate = true;
      const sway = (u, a) => a * Math.sin(t * 1.5 + u * 2) * 4 * u * (1 - u), sw = q.sw ?? 0.12;
      const fo = q.fo ?? -1; OLD.g.visible = (q.o ?? 0) > 0.5;
      if (OLD.g.visible) { const p0 = fo > 0 ? simPt(cut, fo) : (u) => { const p = parab(u, SAGO); return [p[0], p[1], sway(u, sw)]; }; OLD.set(p0, {age: q.ag ?? 0.75, rh: fo > 0 ? lerp(1, 0.4, sm(fo / 1.6)) : 1}); }
      const th = cut.hit, ta = fo - th; spl.visible = OLD.g.visible && ta > 0 && ta < 2.6;
      if (spl.visible) { for (let i = 0; i < SPN; i++) { const s = SPR[i], tt = ta - s[4], y = s[2] * tt - 4.9 * tt * tt, k = tt > 0 && y > -0.1 ? sm(tt / 0.12) : 1e-4; put(spl, i, s[0], WAT + 0.1 + Math.max(0, y), s[1] + s[5] * Math.max(0, tt), s[3] * k, s[3] * k, s[3] * k); } spl.instanceMatrix.needsUpdate = true; }
      const nc = q.nc ?? 0, nt = sm(q.nt ?? 0), na = q.na ?? 0, br = q.br ?? -1; NEW.g.visible = nc > 0.01;
      if (NEW.g.visible) { const split = br > 0;
        const st = (u) => { const a = parab(u, lerp(SAGO - 0.0, lerp(SAGN, SAGB, na), nt)); return [a[0], a[1] + (1 - nt) * 0.26, sway(u, sw)]; };
        NEW.set(split ? simPt(mid, br, true) : st, {c1: nc, lace: q.nl ?? 0, rh: split ? lerp(1, 0.45, sm(br / 1.5)) : lerp(0.22, 1, nt), age: na * 0.85, split}); }
    }
    if (loc === 1) {
      { const sn = q.sn ?? 0, st = sm(sn / 0.45), b = sm((sn - 0.5) / 0.4), on = sn > 0.5; peg.forEach((g, i) => { g.rotation.z = (i ? 1 : -1) * (0.05 - 0.07 * (1 - st) + (on ? 0.05 * b : 0)) * -1; });
        bl.forEach((m, k) => { const s = k ? 1 : -1; m.set((u) => { const x = s * 1.33 * (1 - u), sag = 0.3 * (1 - st) * (1 - Math.pow(x / 1.33, 2)); const l = 1.33 * u, an = b * 1.42; return on ? [s * (1.33 - Math.cos(an * sm(0.2 + u)) * l), 2.28 - Math.sin(an * sm(0.2 + u)) * l * 0.95, 0.16 * Math.sin(u * 2) * b] : [x, 2.28 - sag, 0]; }, (u) => 0.042 * (1 - (on ? 0.7 * u : 0.35 * u * st))); }); }
      { const wa = q.wa ?? 0, hit = q.hit ?? 0, tw = sm(q.tw ?? 0), fl = cl(hit / 3), ln = 1.85;
        BL.forEach((b) => b.t.set((u0) => { const u = lerp(b.s0, b.s1, u0) * 2 - 1, a = b.a + tw * u * 9.5, R = lerp(lerp(0.4, 0.5, fl) * b.r * (1 + 0.35 * Math.abs(u) * (1 - fl)), 0.17 * b.r, tw); return [u * ln, lerp(1.13 + lerp(0.36, 0.13, fl) * (0.5 + 0.5 * Math.sin(a) * b.r) + 0.05 * b.w, 1.95 + Math.sin(a) * R, tw), Math.cos(a) * R * lerp(1.25, 1, tw)]; }, (u) => 0.04 * lerp(1, 0.92, tw) * Math.min(1, 0.25 + 5 * Math.min(u, 1 - u))));
        const wet = sm(wa * 2) * (1 - 0.6 * tw); BL.forEach((b) => b.t.m.material.color.setRGB(1, 1, 1).lerp(tc.set('#a9ab84'), wet * 0.7));
        const jo = sm(wa / 0.2) * (1 - sm((wa - 0.8) / 0.2)); jug.visible = wa > 0.001 && wa < 0.999; jug.position.set(-1.55, lerp(4.8, 3.5, jo), 0.1); jug.rotation.z = -1.9 * jo; jug.scale.setScalar(Math.max(0.01, sm(wa / 0.1) * (1 - sm((wa - 0.9) / 0.1))));
        const hd = (wa - 0.17) / 0.12 * 1.1, tl = (wa - 0.68) / 0.12 * 1.1 - 0.1; drops.visible = wa > 0.17 && wa < 0.81; if (drops.visible) { for (let i = 0; i < DN; i++) { const k = (t * 1.5 + i / DN) % 1, h = hash3(i, 1, 1) - 0.5, w = Math.max(1e-4, sm((hd - k) / 0.1) * sm((k - tl) / 0.1)); put(drops, i, -0.95 + k * 0.5 + h * 0.2, 3.25 - 1.95 * k * k - 0.1 * k, 0.1 + (hash3(i, 2, 1) - 0.5) * 0.25, 0.05 * w, 0.085 * w, 0.05 * w); } drops.instanceMatrix.needsUpdate = true; }
        const hon = sm(hit / 0.25) * (1 - sm((hit - 3) / 0.4)); cob.visible = hit > 0.001 && hit < 3.399; cob.position.set(-0.7 + 0.45 * Math.min(3, hit), 1.72 + 1.5 * Math.abs(Math.sin(Math.PI * Math.max(0, hit - 0.0) + Math.PI / 2 * 0)) + (hit > 3 ? (hit - 3) * 3 : 0), 0.05); cob.scale.setScalar(Math.max(0.01, hon)); }
      { const co = q.co ?? 0; CO.forEach((c) => { const k = cl((co * 1.12 - c.k) / 0.12), e = 1 - Math.pow(1 - k, 2); c.m.visible = k > 0.002; c.m.position.set(c.x, c.y + 2.2 * (1 - e), c.z); c.m.rotation.y = c.r; c.m.scale.setScalar(Math.max(0.01, sm(k / 0.4))); }); }
      { const pu = sm(q.pu ?? 0), off = lerp(0.42, 0.27, pu), rr = lerp(0.36, 0.23, pu), n = lerp(5.2, 7.6, pu), w = lerp(0.085, 0.075, pu);
        PL.forEach((b) => b.t.set((u) => { const x = (u - 0.5) * 7.4, a = x * n * 0.32 + b.p * Math.PI, c = b.a - x * n * 0.45; return [x, 2.05 + Math.sin(a) * off + Math.sin(c) * rr * b.q, Math.cos(a) * off + Math.cos(c) * rr * b.q]; }, w));
        PA.forEach((g, i) => { const s = i ? 1 : -1; g.visible = pu > 0.01; g.position.set(s * (0.75 + 0.4 * pu), 0.95, 0.9); g.rotation.y = i ? 0 : Math.PI; g.scale.setScalar(Math.max(0.01, sm(pu * 5)) * 0.8); });
        SQ.forEach((g, i) => { const s = i % 2 ? 1 : -1, k = sm((q.sq ?? 0)); g.visible = k > 0.01; g.position.set((i < 2 ? -0.75 : 0.75), 2.05 + s * lerp(1.75, 1.35, k), 0.35); g.rotation.z = -s * Math.PI / 2; g.scale.setScalar(Math.max(0.01, k) * 0.7); }); }
      { const F = q.bf ?? -3; BR.forEach((b) => { const fy = lerp(-1.75, 1.75, b.i / 35); b.t.set((u) => { const x = lerp(-3.8, 4.6, u), k = sm((F - x) / 2.0 + 0.5), a = x * 2.2 + b.k * PI2 / 3, c = b.a + x * 1.2; const by = 0.27 * Math.sin(a), bz = 0.2 * Math.sin(2 * a); return [x, 2.2 + lerp(fy, by + 0.19 * b.q * Math.sin(c), k), lerp(0.12 * Math.sin(b.i * 2.4), bz + 0.19 * b.q * Math.cos(c), k)]; }, 0.052); }); }
    }
    if (loc === 2) {
      const li = sm(q.li ?? 0), y = lerp(-11.55, -8.6, li), sw = 0.035 * Math.sin(t * 1.3) * li; HANG.rotation.z = sw; CAR.position.set(0, y, 0); CAR.rotation.y = 0.35 + 0.06 * Math.sin(t * 0.5) * li; CAR.rotation.z = -sw * 0.5;
      const kn = y + 4.0; vr.forEach((v, k) => v.set((u) => { const yy = lerp(0, kn, u), a = yy * 3.4 + k * PI2 / 3; return [0.085 * Math.cos(a), yy, 0.085 * Math.sin(a)]; }, 0.1));
      const ry = CAR.rotation.y; sl.forEach((v, k) => { const px = k < 2 ? -1.6 : 1.6, pz = k % 2 ? 0.93 : -0.93, X = px * Math.cos(ry) + pz * Math.sin(ry), Z = -px * Math.sin(ry) + pz * Math.cos(ry); v.set((u) => [X * u, lerp(kn, y + 0.6, u), Z * u], 0.055); });
    }
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
