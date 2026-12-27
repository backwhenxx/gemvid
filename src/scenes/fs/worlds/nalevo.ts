// @ts-nocheck
// Мир «Грузовики не поворачивают налево» (28.12, «ШТА?!», Ф1 «цифра из ничего»). 1 ед. = 2 м, север = −z, движение правостороннее, квартал 34 ед.
// loc 0 — перекрёсток в городе · 1 — стоянка грузовиков (rows, go) · 2 — макро: колесо и банка (1 ед. = 10 см) · 3 — десять грузовиков, девять направо (fan)
// q: h — путь героя по PATH.L (стоит на s=34.5), c/cn/cp — колонна (путь, число, 0=R 1=O), tr — встречные, ew — ждущие сбоку, qu — хвост сзади,
//    fu — топливо в баке, sm — дым, bl — поворотник, dl/dr — нарисованные пути (красный влево, зелёный вокруг), cu — куб топлива, pa — посылки, dg — опасность 0..1, jar — банка
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeKit, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 1;
export const SKYFOLLOW = true;
const cl = (x) => Math.min(1, Math.max(0, x));
const PD = 34, FL = 1.53;
export const T = {
  sign: [0.4, 5.6, -5.4], tank: [2.0, 1.0, 4.6], onc: [-1, 1.4, -6], tail: [1, 1.4, 21], left: [-9, 0.4, -1], loop: [18, 0.4, -31], cube: [-9, 13, -8.6], house: [12, 14, -6],
  jar: [0.55, 1.4, 6], cornerL: [-5.4, 2.6, 0], cornerR: [5.4, 2.6, 2], one: [-14, 0.4, 4], nine: [9, 0.4, -4], box: [18, 0.7, 5],
};
export const ORBITS = {hook: {c: [2, 1.6, 3], r: [19, 16], h: [10, 6.5], a: [75, 12], fov: 50}};
export const CAMS = {
  h0: {pos: [5.327, 8.1, 18.65], look: [2, 1.6, 3], fov: 50}, h1: {pos: [1.5, 9.5, 22], look: [4.5, 1.6, 1], fov: 50},
  t0: {pos: [11, 88, 4], look: [11, 0, -16], fov: 46}, t1: {pos: [11, 80, 6], look: [11, 0, -16], fov: 46},
  w0: {pos: [9.5, 6.4, 17], look: [0.2, 1.0, 0], fov: 48}, w1: {pos: [8.6, 4.6, 13.5], look: [0.2, 1.2, 0], fov: 48},
  k0: {pos: [7.2, 2.9, 9.2], look: [1.4, 0.8, 4.4], fov: 44}, q0: {pos: [9, 13, 33], look: [1.5, 0.6, 8], fov: 50}, r0: {pos: [11, 10, 25], look: [3.6, 0.6, 5], fov: 50},
  j0: {pos: [1.6, 4.2, 15], look: [-0.7, 1.7, 0], fov: 38}, j1: {pos: [1.3, 3.7, 13.6], look: [-0.4, 1.1, 0], fov: 38},
  l0: {pos: [3, 5, 12], look: [0, 0.8, -4], fov: 50}, l1: {pos: [4, 24, 29], look: [0, 0, -20], fov: 50},
  c0: {pos: [9, 7, 26], look: [-7, 5, -12], fov: 54}, c1: {pos: [10, 13, 36], look: [-5, 6.5, -14], fov: 54},
  p0: {pos: [2, 6.5, 17], look: [12, 0.8, 3], fov: 50}, p1: {pos: [8, 6, 17], look: [17, 0.8, 3], fov: 50},
  g0: {pos: [3, 10, 27], look: [0, 0.8, -8], fov: 50}, g1: {pos: [4, 13, 31], look: [0, 0, -8], fov: 50},
  d0: {pos: [0, 20, 29], look: [0, 1, -1], fov: 48}, d1: {pos: [0, 17, 26], look: [0, 1.2, -1], fov: 48},
  f0: {pos: [0, 32, 46], look: [0, 0, -7], fov: 54}, f1: {pos: [0, 35, 44], look: [0, 0, -9], fov: 54},
  e0: {pos: [10, 24, 34], look: [3, 0, -6], fov: 52}, e1: {pos: [20.35, 11.6, 7.92], look: [2, 1.6, 3], fov: 50},
  cover: {pos: [9, 7, 19], look: [3.4, 1.8, 1], fov: 46},
};
// пути: ломаные из отрезков и четвертей окружности
const mkPath = (segs) => { const P = []; for (const g of segs) { if (g.a) { const n = Math.ceil(Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]) / 0.5); for (let i = 0; i < n; i++) P.push([lerp(g.a[0], g.b[0], i / n), lerp(g.a[1], g.b[1], i / n)]); } else { const n = 16; for (let i = 0; i < n; i++) { const w = lerp(g.w[0], g.w[1], i / n); P.push([g.c[0] + g.r * Math.cos(w), g.c[1] + g.r * Math.sin(w)]); } } }
  const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const at = (s) => { s = Math.min(S[S.length - 1] - 1e-3, Math.max(0, s)); let a = 0, b = S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } const k = (s - S[a]) / (S[b] - S[a]); return [lerp(P[a][0], P[b][0], k), lerp(P[a][1], P[b][1], k)]; };
  return {len: S[S.length - 1], at, pose: (s) => { const f = at(s + 0.9), r = at(s - 0.9), m = at(s); return [m[0], m[1], Math.atan2(-(f[0] - r[0]), -(f[1] - r[1]))]; }}; };
const H = Math.PI / 2;
export const PATH = {
  L: mkPath([{a: [1, 40], b: [1, 3]}, {c: [-3, 3], r: 4, w: [0, -H]}, {a: [-3, -1], b: [-90, -1]}]),
  R: mkPath([{a: [3, 60], b: [3, 6.5]}, {c: [6.5, 6.5], r: 3.5, w: [2 * H, 3 * H]}, {a: [6.5, 3], b: [100, 3]}]),
  O: mkPath([{a: [3, 40], b: [3, -27.5]}, {c: [6.5, -27.5], r: 3.5, w: [2 * H, 3 * H]}, {a: [6.5, -31], b: [27.5, -31]}, {c: [27.5, -27.5], r: 3.5, w: [-H, 0]}, {a: [31, -27.5], b: [31, -6.5]}, {c: [27.5, -6.5], r: 3.5, w: [0, H]}, {a: [27.5, -3], b: [-90, -3]}]),
};
const tint = (g, hex) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k); const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.computeVertexNormals(); return g; };
const bx = (w, h, d, x, y, z, hex) => tint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex);
const side = (pts, w, hex) => { const s = new THREE.Shape(); pts.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y))); s.closePath(); const g = new THREE.ExtrudeGeometry(s, {depth: w, bevelEnabled: false}); g.translate(0, 0, -w / 2); g.rotateY(-H); return tint(g, hex); }; // (z, y) → ось z вперёд = −z
const wheel = (r, w, x, z) => [tint(new THREE.CylinderGeometry(r, r, w, 12).rotateZ(H).translate(x, r, z), '#2e3038'), tint(new THREE.CylinderGeometry(r * 0.5, r * 0.5, w + 0.05, 8).rotateZ(H).translate(x, r, z), '#d9d4c8')];
const slab = (a, b, w, hex, off = 0.02) => { const dy = b[1] - a[1], dz = b[0] - a[0], L = Math.hypot(dy, dz); return tint(new THREE.BoxGeometry(w, 0.05, L).rotateX(-Math.atan2(dy, dz)).translate(0, (a[1] + b[1]) / 2 + off, (a[0] + b[0]) / 2 - off), hex); };
// фургон доставки: нос к −z, длина 4.7
const BR = '#8a5230', BR2 = '#6f3f24';
const truckGeo = () => mergeGeometries([
  side([[2.3, 0.42], [2.3, 2.25], [-1.25, 2.25], [-1.72, 1.55], [-2.32, 1.28], [-2.38, 0.42]], 1.62, BR),
  bx(1.66, 0.09, 3.5, 0, 2.29, 0.52, '#f3ead8'), bx(1.68, 0.16, 4.2, 0, 1.36, 0.2, '#f0b93a'), bx(1.68, 0.16, 4.62, 0, 0.44, -0.03, BR2),
  slab([-1.3, 2.18], [-1.69, 1.6], 1.4, '#2f3d55'), bx(1.67, 0.56, 0.62, 0, 1.78, -1.02, '#2f3d55'), bx(1.3, 0.2, 0.06, 0, 0.88, -2.36, '#3a3f4c'),
  ...[-1, 1].flatMap((s) => [bx(0.24, 0.2, 0.08, s * 0.58, 1.08, -2.35, '#fff3cf'), bx(0.16, 0.26, 0.06, s * 0.68, 0.85, 2.31, '#d8392c'), bx(0.7, 1.35, 0.05, s * 0.37, 1.38, 2.31, '#7a4729'), bx(0.12, 0.3, 0.2, s * 0.98, 1.6, -1.45, '#2e3038'), ...wheel(0.4, 0.3, s * 0.72, -1.4), ...wheel(0.4, 0.3, s * 0.72, 1.35)]),
  bx(1.7, 0.14, 0.16, 0, 0.42, 2.34, '#3a3f4c'), bx(1.7, 0.16, 0.16, 0, 0.42, -2.42, '#3a3f4c')]);
const carGeo = (hex) => mergeGeometries([bx(1.12, 0.46, 2.7, 0, 0.52, 0, hex), side([[1.02, 0.74], [0.72, 1.16], [-0.35, 1.16], [-0.82, 0.74]], 0.98, '#33415a'), bx(0.96, 0.06, 1.06, 0, 1.19, 0.18, hex),
  ...[-1, 1].flatMap((s) => [bx(0.24, 0.13, 0.06, s * 0.38, 0.58, -1.36, '#fff3cf'), bx(0.24, 0.13, 0.06, s * 0.38, 0.58, 1.36, '#d8392c'), ...wheel(0.27, 0.2, s * 0.5, -0.82), ...wheel(0.27, 0.2, s * 0.5, 0.84)])]);

export function build(scene, sky) {
  const K = makeKit(scene, {walk: '#d3ccbf', road: '#6a6e7b', red: '#e0402f', yel: '#f2b632', fuel: '#f2a42a', cardb: '#c9975f', tape: '#f1dfb8', pole: '#4a5260'});
  const {add, box, cyl, cloud, M, blob, tree} = K;
  const sun = scene.children.find((o) => o.isDirectionalLight && o.castShadow);
  if (sun) { const c = sun.shadow.camera; c.left = -44; c.right = 44; c.top = 44; c.bottom = -44; c.near = 1; c.far = 300; c.updateProjectionMatrix(); sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.08; }
  if (scene.fog) { scene.fog.near = 75; scene.fog.far = 240; }
  const o4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), e3 = new THREE.Euler();
  const put = (im, i, x, y, z, s, ry = 0) => { const Z = Array.isArray(s) ? s : [s, s, s]; im.setMatrixAt(i, o4.compose(v3.set(x, y, z), q0.setFromEuler(e3.set(0, ry, 0)), s3.set(Z[0], Z[1], Z[2]))); };
  const VM = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1});
  const inst = (geo, material, n, parent, cast = true) => { const im = new THREE.InstancedMesh(geo, material, n); im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false; parent.add(im); return im; };
  const grp = (p = scene) => { const g = new THREE.Group(); p.add(g); return g; };
  const cloudG = grp(sky); [[-60, 78, -230, 7, 3], [36, 96, -250, 8, 11], [95, 70, -220, 6, 21], [-12, 122, -260, 6, 31]].forEach((c) => cloud(cloudG, ...c));
  const L0 = grp(), L1 = grp(), L2 = grp(), L3 = grp();
  const TG = truckGeo(), CG = ['#d9483a', '#3f7fc4', '#f4f0e6', '#f2b632', '#4f9a6a'].map(carGeo);

  // ═══ 0: город
  add(new THREE.PlaneGeometry(420, 420).rotateX(-H), 'road', 0, 0, 0, {parent: L0, cast: false});
  const blk = (() => { const s = new THREE.Shape(), a = 13, r = 2.5; s.moveTo(-a + r, -a); s.lineTo(a - r, -a); s.absarc(a - r, -a + r, r, -H, 0); s.lineTo(a, a - r); s.absarc(a - r, a - r, r, 0, H); s.lineTo(-a + r, a); s.absarc(-a + r, a - r, r, H, 2 * H); s.lineTo(-a, -a + r); s.absarc(-a + r, -a + r, r, 2 * H, 3 * H); return new THREE.ExtrudeGeometry(s, {depth: 0.16, bevelEnabled: false, curveSegments: 5}).rotateX(-H); })();
  const N = 4, bi = inst(blk, M('walk'), (2 * N) ** 2, L0); let bn = 0;
  const mk = [], walls = [], roofs = [];
  const B = (x0, x1, z0, z1, h, hex) => { const w = x1 - x0, d = z1 - z0, x = (x0 + x1) / 2, z = (z0 + z1) / 2; walls.push(bx(w, h, d, x, 0.16 + h / 2, z, hex)); roofs.push(bx(w + 0.4, 0.4, d + 0.4, x, h + 0.36, z, '#e9e1d2')); return [x, z, h]; };
  const WC = ['#c9785a', '#d9a878', '#b9654e', '#e3d2b4', '#a9826a', '#cfc4b2', '#8fa3b5'];
  for (let i = -N; i < N; i++) for (let j = -N; j < N; j++) {
    const cx = (i + 0.5) * PD, cz = (j + 0.5) * PD; put(bi, bn++, cx, 0, cz, 1);
    if (j === -1 && i === -1 || i === 0 && j === 0) continue; // площадка под куб, сквер
    const south = j >= 0, ne = i === 0 && j === -1, R = (k) => hash3(i * 7 + k, j * 13 + k, 5);
    for (let k = 0; k < 4; k++) {
      const x0 = cx + (k % 2 ? 0.6 : -11), z0 = cz + (k > 1 ? 0.6 : -11), hx = x0 + 10.4 - R(k) * 0.8, hz = z0 + 10.4;
      let h = south ? (Math.abs(i + 0.5) < 1 && j === 0 ? 1 + Math.floor(R(k) * 1.99) : 2 + Math.floor(R(k) * 4)) : ne ? (k === 2 ? 11 : 2 + Math.floor(R(k) * 2)) : 5 + Math.floor(R(k) * 13) + (j < -2 ? 5 : 0);
      if (Math.abs(i + 0.5) > 1 && j === -1) h = 4 + Math.floor(R(k) * 6);
      const [x, z, hh] = B(x0, hx, z0, hz, h * FL, ne && k === 2 ? '#c9785a' : WC[Math.floor(R(k + 9) * 7)]);
      if (h > 1 && R(k + 20) > 0.35) { // бочка на крыше и вентиляция
        const y = hh + 0.56, px = x + (R(k + 21) - 0.5) * 5, pz = z + (R(k + 22) - 0.5) * 5;
        roofs.push(bx(1.7, 0.9, 1.7, px, y + 0.45, pz, '#6a6058'), tint(new THREE.CylinderGeometry(0.95, 0.95, 1.7, 10).translate(px, y + 1.75, pz), '#9a6440'), tint(new THREE.ConeGeometry(1.1, 0.7, 10).translate(px, y + 2.95, pz), '#6e4a33'));
      } roofs.push(bx(1.5, 0.7, 1.1, x + 3, hh + 0.9, z - 2.6, '#b8bcc0'));
    }
  }
  const wm = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1}); wm.customProgramCacheKey = () => 'nalevoW';
  wm.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float bxm(float f, float a, float b, float w){ return smoothstep(a - w, a + w, f) * (1. - smoothstep(b - w, b + w, f)); }').replace('#include <color_fragment>', `#include <color_fragment>
      vec3 nn = normalize(cross(dFdx(vW), dFdy(vW))); float u = abs(nn.x) > .5 ? vW.z : vW.x; vec2 g = vec2(u / 1.72 + .5, (vW.y - .16) / ${FL}); vec2 f = fract(g), id = floor(g), w = min(fwidth(g), vec2(1.));
      float shop = 1. - step(1., g.y); vec2 lo = mix(vec2(.27, .24), vec2(.08, .14), shop), hi = mix(vec2(.73, .82), vec2(.92, .78), shop);
      float m = bxm(f.x, lo.x, hi.x, w.x * .7 + .01) * bxm(f.y, lo.y, hi.y, w.y * .7 + .01); m = mix(m, .3, smoothstep(.22, .5, max(w.x, w.y))) * step(abs(nn.y), .5);
      float r = h2(id + vec2(step(.5, abs(nn.x)) * 17., 3.)); vec3 gw = mix(vec3(.17, .25, .36), vec3(.42, .56, .68), r * .7); gw = mix(gw, vec3(.98, .80, .46), step(.86, r)); diffuseColor.rgb = mix(diffuseColor.rgb, gw, m * .92);
      float aw = shop * bxm(f.y, .82, .97, .02) * step(abs(nn.y), .5); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.80, .28, .20), vec3(.20, .45, .42), step(.5, h2(floor(vec2(u / 5.2, 1.))))), aw);`); };
  { const m = new THREE.Mesh(mergeGeometries(walls), wm); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; L0.add(m); const r = new THREE.Mesh(mergeGeometries(roofs), VM); r.castShadow = r.receiveShadow = true; r.frustumCulled = false; L0.add(r); }
  // разметка
  const box1 = new THREE.BoxGeometry(1, 0.05, 1), yl = [], wl = [];
  for (let i = -3; i <= 3; i++) for (let j = -N; j < N; j++) { const a = i * PD, c = (j + 0.5) * PD; for (const s of [-1, 1]) { yl.push([a + s * 0.13, c, 0.13, 20.6], [c, a + s * 0.13, 20.6, 0.13]); for (let k = 0; k < 6; k++) { const o = c - 8.75 + k * 3.5; wl.push([a + s * 2, o, 0.14, 1.7], [o, a + s * 2, 1.7, 0.14]); } } }
  for (const [a, b] of [[0, 0], [0, -1], [1, -1], [1, 0]]) for (const s of [-1, 1]) { for (let k = 0; k < 8; k++) { const o = -3.5 + k; wl.push([a * PD + o, b * PD + s * 5.5, 0.55, 1.5], [a * PD + s * 5.5, b * PD + o, 1.5, 0.55]); } }
  for (const [L, r] of [[yl, 'yel'], [wl, 'white']]) { const im = inst(box1, M(r), L.length, L0, false); L.forEach(([x, z, w, d], i) => put(im, i, x, 0.03, z, [w, 1, d])); }
  // сквер на юго-востоке: газон, дорожки, скамейки, клумбы, фонтан
  add(new THREE.BoxGeometry(21.4, 0.12, 21.4), 'grass', 17, 0.2, 17, {parent: L0, cast: false}); for (const a of [0, H]) add(new THREE.BoxGeometry(30, 0.1, 1.8), 'sand', 17, 0.25, 17, {parent: L0, cast: false, rot: [0, a + H / 2, 0]}).scale.x = 0.93;
  cyl(2.6, 2.8, 0.5, 'stone', 17, 0.45, 17, {parent: L0, seg: 18}); cyl(2.2, 2.2, 0.1, 'water', 17, 0.72, 17, {parent: L0, seg: 18, cast: false}); cyl(0.3, 0.45, 1.5, 'stone', 17, 1.1, 17, {parent: L0});
  for (const [x, z, a] of [[8.2, 11.5, H], [8.2, 18, H], [11.8, 8.2, 0], [18, 8.2, 0], [24, 8.2, 0]]) { const g = grp(L0); g.position.set(x, 0.26, z); g.rotation.y = a; box(1.9, 0.1, 0.55, 'wood', 0, 0.42, 0, {parent: g}); box(1.9, 0.5, 0.08, 'wood', 0, 0.75, 0.3, {parent: g}); for (const k of [-0.7, 0.7]) box(0.1, 0.4, 0.5, 'dark', k, 0.2, 0, {parent: g}); }
  for (const [x, z] of [[9.6, 14.6], [14.8, 9.4], [9.4, 22], [21, 9.4]]) { cyl(1.0, 1.05, 0.26, 'stone', x, 0.36, z, {parent: L0, seg: 14}); for (let k = 0; k < 9; k++) add(blob(0.24, k + x, 0.2, 1.5), ['red', 'yel', 'white'][k % 3], x + 0.62 * Math.cos(k * 2.4) * (k ? 1 : 0), 0.62, z + 0.62 * Math.sin(k * 2.4) * (k ? 1 : 0), {parent: L0}); }
  for (let i = 0; i < 40; i++) { const x = 7.2 + 19.6 * hash3(i, 31, 1), z = 7.2 + 19.6 * hash3(i, 32, 1); add(blob(0.16 + 0.14 * hash3(i, 33, 1), i, 0.3, 1.5, 1, 0.8, 1, 0), i % 2 ? 'leaf' : 'leaf2', x, 0.3, z, {parent: L0, cast: false}); }
  // площадка-паркинг на месте куба
  add(new THREE.BoxGeometry(21, 0.1, 21), 'asphalt', -17, 0.2, -17, {parent: L0, cast: false}); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) box(0.14, 0.05, 4.4, 'white', -25.5 + i * 2.8, 0.28, -17 + s * 6.6, {parent: L0, cast: false, r: 0.01});
  const pk = grp(L0); [[0, 1, 0], [1, 1, 2], [3, 1, 3], [4, 1, 1], [2, -1, 4], [5, -1, 0], [0, -1, 3]].forEach(([i, s, c]) => { const m = new THREE.Mesh(CG[c], VM); m.position.set(-24.1 + i * 2.8, 0.25, -17 + s * 6.6); m.castShadow = true; pk.add(m); });
  // светофоры, знак «налево нельзя», фонари, деревья, гидранты, урны
  for (const [x, z, sx] of [[-4.9, -4.9, 1], [4.9, -4.9, -1]]) { cyl(0.09, 0.13, 6.4, 'pole', x, 3.2, z, {parent: L0}); if (z < 0) { box(4.6, 0.12, 0.12, 'pole', x + sx * 2.3, 6.3, z, {parent: L0, r: 0.02}); } box(0.42, 1.15, 0.36, 'yel', z < 0 ? x + sx * 3.6 : x, z < 0 ? 5.6 : 4.4, z + 0.1, {parent: L0, r: 0.05}); add(new THREE.SphereGeometry(0.15, 10, 8), '#4fdf6a', z < 0 ? x + sx * 3.6 : x, z < 0 ? 5.25 : 4.05, z + 0.26, {parent: L0, cast: false, material: new THREE.MeshBasicMaterial({color: '#4fdf6a'})}); }
  const sgn = grp(L0); { const g = sgn; g.position.set(0.3, 5.5, -4.75); add(new THREE.CylinderGeometry(1.25, 1.25, 0.12, 28).rotateX(H), 'white', 0, 0, 0, {parent: g}); add(new THREE.TorusGeometry(1.12, 0.16, 8, 32), 'red', 0, 0, 0.08, {parent: g, cast: false});
    box(0.2, 0.85, 0.08, 'dark', 0.32, -0.3, 0.1, {parent: g, r: 0.01}); box(0.62, 0.2, 0.08, 'dark', 0.08, 0.2, 0.1, {parent: g, r: 0.01}); add(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 3).rotateX(H).rotateZ(H), 'dark', -0.38, 0.2, 0.1, {parent: g}); box(0.17, 2.1, 0.08, 'red', 0, 0, 0.18, {parent: g, r: 0.01, rot: [0, 0, H / 2]}); box(4.4, 0.12, 0.12, 'pole', -2.6, 0.8, -0.15, {parent: g, r: 0.02}); }
  for (const [x, z, s] of [[-5.2, 12, 1], [5.2, -12, 3], [-5.2, -26, 4], [-5.2, 22, 6], [24.5, 13, 7], [22.5, 24, 8], [14.5, 25, 13], [25.5, 19, 14], [16, -5.2, 9], [-14, 5.2, 10], [-20, -5.2, 11], [25, -5.2, 12]]) { tree(x, 0.16, z, 1.7, 0.72, s * 11, {}); L0.add(scene.children[scene.children.length - 1]); }
  for (const [x, z] of [[4.8, 8.6], [-4.8, 17], [9.6, 4.8], [-9, -4.8]]) { cyl(0.16, 0.19, 0.6, 'red', x, 0.46, z, {parent: L0}); add(new THREE.SphereGeometry(0.17, 8, 6), 'red', x, 0.78, z, {parent: L0}); cyl(0.08, 0.08, 0.48, 'red', x, 0.55, z, {parent: L0, rot: [0, 0, H]}); }
  // машины
  const truck = (p) => { const m = new THREE.Mesh(TG, VM); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
  const hero = grp(L0); truck(hero);
  const tk = grp(hero); box(0.1, 0.72, 1.5, 'dark', 0.8, 0.92, 0.1, {parent: tk, r: 0.02}); const tf = add(new THREE.BoxGeometry(0.1, 1, 1.32), 'fuel', 0.84, 0.92, 0.1, {parent: tk, cast: false, mat: {emissive: 1, ei: 0.35}});
  const blM = new THREE.MeshBasicMaterial({color: '#ffb02a'}), bls = [[-0.84, 1.08, -2.2], [-0.72, 1.2, 2.36]].map((p) => add(new THREE.SphereGeometry(0.17, 8, 6), 'yel', ...p, {parent: hero, material: blM, cast: false}));
  const puff = Array.from({length: 9}, (_, i) => { const m = add(blob(0.42, 60 + i, 0.2, 1.6), '#a9a6a6', 0, 0, 0, {parent: L0, cast: false, recv: false}); return m; });
  const conv = Array.from({length: 7}, () => truck(L0));
  const stream = [-1, -3].flatMap((x, l) => Array.from({length: 14}, (_, i) => { const m = new THREE.Mesh(CG[(i * 3 + l * 2) % 5], VM); m.castShadow = true; m.rotation.y = Math.PI; L0.add(m); return {m, x, i, l}; }));
  const ews = [[8.6, -1, 0], [11.9, -1, 2], [8.4, -3, 3], [-8.6, 1, 1], [-8.4, 3, 4], [-11.8, 3, 2]].map(([x, z, c]) => { const m = new THREE.Mesh(CG[c], VM); m.castShadow = true; m.position.set(x, 0, z); m.rotation.y = x > 0 ? H : -H; L0.add(m); return m; });
  const que = Array.from({length: 7}, (_, i) => { const m = new THREE.Mesh(CG[[2, 0, 1, 3, 4, 2, 0][i]], VM); m.castShadow = true; L0.add(m); return m; });
  // нарисованные пути
  const chev = (() => { const s = new THREE.Shape(); [[-0.95, 0.55], [0, -0.55], [0.95, 0.55], [0.95, 1.15], [0, 0.05], [-0.95, 1.15]].forEach(([x, y], i) => (i ? s.lineTo(x, -y) : s.moveTo(x, -y))); return new THREE.ExtrudeGeometry(s, {depth: 0.1, bevelEnabled: false}).rotateX(-H); })();
  const mkc = (p, s0, s1, st, col) => { const n = Math.floor((s1 - s0) / st), im = inst(chev, new THREE.MeshBasicMaterial({color: col}), n, L0, false); return {p, s0, st, n, im, k: -1}; };
  const cL = mkc(PATH.L, 22, 62, 1.9, '#f0412e'), cO = mkc(PATH.O, 22, 176, 1.9, '#35c65a');
  const drawC = (c, k, big) => { c.im.visible = k > 0.001; if (!c.im.visible || k + big * 10 === c.k) return; c.k = k + big * 10; for (let i = 0; i < c.n; i++) { const a = cl(k * (c.n + 3) - i), [x, z, th] = c.p.pose(c.s0 + i * c.st); put(c.im, i, x, 0.12, z, 1e-4 + sm(a / 2) * big, th); } c.im.instanceMatrix.needsUpdate = true; };
  // куб топлива
  const cubeM = new THREE.MeshStandardMaterial({color: '#f2a42a', roughness: 0.5, emissive: '#c26a10', emissiveIntensity: 0.28, flatShading: true}), SC = 16.8, cube = grp(L0); cube.position.set(-17, 0.26, -17);
  const cg = new THREE.BoxGeometry(SC, 1, SC).translate(0, 0.5, 0), cm = new THREE.Mesh(cg, cubeM); cm.castShadow = cm.receiveShadow = true; cube.add(cm);
  const ctop = add(new THREE.PlaneGeometry(SC - 0.1, SC - 0.1, 14, 14).rotateX(-H), '#ffd074', 0, 0, 0, {parent: cube, cast: false}); const rings = Array.from({length: 10}, (_, i) => box(SC + 0.1, 0.1, SC + 0.1, '#c97a1c', 0, (i + 1) * SC / 11, 0, {parent: cube, cast: false, r: 0.01}));
  // посылки
  const PX_ = [9.5, 12.8, 16.1, 19.4, 22.7, 26], par = PX_.map((x, i) => { const g = grp(L0), s = 0.75 + 0.35 * hash3(i, 2, 3); box(1.2 * s, 0.9 * s, s, 'cardb', 0, 0.45 * s, 0, {parent: g}); box(0.2, 0.92 * s, 1.02 * s, 'tape', 0, 0.46 * s, 0, {parent: g, cast: false, r: 0.01}); g.position.set(x, 0.16, 5.0); g.rotation.y = 0.5 * (hash3(i, 7, 1) - 0.5); return g; });
  // опасность: знаки-треугольники на переходах
  const tri = (() => { const s = new THREE.Shape(), h = new THREE.Path(), P = (R) => [0, 1, 2].map((i) => [R * Math.cos(H + i * 4 * H / 3), R * Math.sin(H + i * 4 * H / 3)]); P(1.55).forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return new THREE.ExtrudeGeometry(s, {depth: 0.18, bevelEnabled: false}); })();
  const wrn = [[-5.5, -2.9], [-5.5, 0], [-5.5, 2.9], [5.5, 0]].map(([x, z]) => { const g = grp(L0); g.position.set(x, 1.0, z); add(tri, 'red', 0, 0, 0, {parent: g}); add(tri, 'white', 0, 0, 0.1, {parent: g, cast: false}).scale.set(0.68, 0.68, 0.7); box(0.2, 0.62, 0.1, 'dark', 0, 0.16, 0.28, {parent: g, r: 0.01, cast: false}); box(0.2, 0.18, 0.1, 'dark', 0, -0.36, 0.28, {parent: g, r: 0.01, cast: false}); return g; });

  // ═══ 1 и 3: стоянка
  for (const L of [L1, L3]) add(new THREE.PlaneGeometry(500, 500).rotateX(-H), 'road', 0, 0, -60, {parent: L, cast: false});
  const NC = 31, NR = 40, lot = inst(TG, VM, NC * NR, L1), li = inst(box1, M('white'), (NC + 1) * NR, L1, false);
  for (let r = 0; r < NR; r++) for (let c = 0; c <= NC; c++) put(li, r * (NC + 1) + c, (c - NC / 2) * 2.7, 0.03, -r * 6.4, [0.12, 1, 4.9]);
  const cloudShed = (L, z) => { box(150, 9, 14, 'wall', 0, 4.5, z, {parent: L, r: 0.1}); box(152, 0.8, 15, 'metal', 0, 9.3, z, {parent: L, r: 0.1}); for (let i = 0; i < 17; i++) box(5, 5.4, 0.3, i % 4 === 1 ? 'dark' : 'steel2', -56 + i * 7, 2.7, z + 7.1, {parent: L, r: 0.05}); };
  K.P.steel2 = '#9fb0bd'; cloudShed(L3, -36); for (let i = 0; i < 9; i++) { box(4.6, 0.3, 2.6, 'glassDark', -32 + i * 8, 9.85, -36.5, {parent: L3, r: 0.05}); box(1.6, 1.2, 1.6, 'stone', -28 + i * 8, 10.3, -39.5, {parent: L3}); } cloudShed(L1, -268);
  let lk = null; const setLot = (go) => { if (lk === go) return; lk = go; for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) { let z = -r * 6.4, k = r * NC + c; if (r < 3) { const a = cl(go * 1.9 - r * 0.22 - 0.05 * hash3(c, r, 1)); z += 62 * a * a; } put(lot, k, (c - (NC - 1) / 2) * 2.7, 0, z, 1, Math.PI); } lot.instanceMatrix.needsUpdate = true; };
  for (let i = 0; i < 24; i++) box(1.9, 0.05, 0.18, 'yel', -46 + i * 4, 0.03, 5.2, {parent: L1, cast: false, r: 0.01}); for (let i = 0; i < 7; i++) { const x = -20 + i * 6.75; box(0.36, 0.05, 2.6, 'white', x, 0.03, 9.2, {parent: L1, cast: false, r: 0.01}); add(new THREE.CylinderGeometry(0.95, 0.95, 0.05, 3), 'white', x, 0.03, 11.1, {parent: L1, cast: false}); }
  box(120, 0.24, 30, 'walk', 0, 0.12, 34.4, {parent: L3, cast: false, r: 0.05}); box(120, 0.2, 26, 'grass', 0, 0.2, 34.4, {parent: L3, cast: false, r: 0.05}); for (let i = 0; i < 17; i++) { const x = -20 + i * 2.5; add(blob(0.95 + 0.3 * hash3(i, 4, 4), i, 0.2, 1.6, 1.15, 0.85, 1), i % 2 ? 'leaf' : 'leaf2', x, 0.85, 23 + hash3(i, 5, 4), {parent: L3}); add(blob(0.5, i + 40, 0.2, 1.6), i % 3 ? 'red' : 'yel', x + 1.1, 0.5, 25.4 + hash3(i, 6, 4), {parent: L3}); }
  // десять грузовиков
  const FX = Array.from({length: 10}, (_, i) => (i - 4.5) * 2.75), FT_ = FX.map(() => truck(L3)), tr3 = [['red', 1], ['good', 9]]; K.P.good = '#35c65a';
  const str = FX.map((_, i) => [0, 1].map(() => add(new THREE.BoxGeometry(1, 0.06, 1), i ? 'good' : 'red', 0, 0.05, 0, {parent: L3, cast: false})));
  for (let i = 0; i <= 10; i++) box(0.12, 0.05, 5, 'white', (i - 5) * 2.75, 0.03, 9, {parent: L3, cast: false, r: 0.01});
  for (let i = 0; i < 16; i++) box(1.9, 0.05, 0.16, 'white', -45 + i * 6, 0.03, 13.6, {parent: L3, cast: false, r: 0.01});
  for (let i = 0; i < 9; i++) { const x = -20 + i * 5; cyl(0.14, 0.42, 0.9, 'hot', x, 0.5, 16.5, {parent: L3}); cyl(0.26, 0.33, 0.2, 'white', x, 0.56, 16.5, {parent: L3, cast: false}); box(0.95, 0.1, 0.95, 'hot', x, 0.05, 16.5, {parent: L3}); }

  // ═══ 2: макро
  { add(new THREE.PlaneGeometry(200, 60).rotateX(-H), 'road', 0, 0, -10, {parent: L2, cast: false}); box(200, 1.3, 14, 'walk', 0, 0.3, 17.6 - 34, {parent: L2, r: 0.2}); 
    const w = grp(L2); w.position.set(-3.9, 3.9, 0.6); add(new THREE.CylinderGeometry(3.9, 3.9, 2.4, 40).rotateX(H), 'tyre', 0, 0, 0, {parent: w}); for (let i = 0; i < 30; i++) { const a = i / 30 * 4 * H; box(0.28, 0.42, 2.44, 'dark', Math.cos(a) * 3.86, Math.sin(a) * 3.86, 0, {parent: w, rot: [0, 0, a + H], r: 0.05}); }
    cyl(2.5, 2.5, 0.2, 'metal', 0, 0, 1.2, {parent: w, rot: [H, 0, 0], seg: 28}); cyl(1.0, 1.1, 0.5, 'white', 0, 0, 1.4, {parent: w, rot: [H, 0, 0], seg: 18}); for (let i = 0; i < 6; i++) { const a = i / 6 * 4 * H; cyl(0.5, 0.5, 0.1, 'dark', Math.cos(a) * 1.75, Math.sin(a) * 1.75, 1.3, {parent: w, rot: [H, 0, 0], seg: 14}); cyl(0.14, 0.14, 0.3, 'dark', Math.cos(a + 0.5) * 0.72, Math.sin(a + 0.5) * 0.72, 1.65, {parent: w, rot: [H, 0, 0], seg: 6}); }
    add(new THREE.TorusGeometry(4.6, 0.35, 8, 32, 2 * H), 'dark', -3.9, 3.9, 1.6, {parent: L2});
    const s = new THREE.Shape(); s.moveTo(-26, 3.4); s.lineTo(-8.7, 3.4); s.absarc(-3.9, 3.9, 4.7, 2 * H, 0, true); s.lineTo(24, 3.4); s.lineTo(24, 22); s.lineTo(-26, 22); s.closePath(); add(new THREE.ExtrudeGeometry(s, {depth: 1.2, bevelEnabled: false, curveSegments: 24}), BR, 0, 0, 0.2, {parent: L2}); add(new THREE.BoxGeometry(50, 14, 0.5), 'dark', -1, 8, -3, {parent: L2}); box(50, 1.4, 0.2, 'yel', -1, 13.5, 1.5, {parent: L2, r: 0.05});
    box(5.4, 2.7, 1.5, 'metal', 5.2, 4.3, 1.3, {parent: L2, r: 0.5}); for (const x of [3.6, 6.8]) box(0.4, 2.8, 1.6, 'dark', x, 4.3, 1.32, {parent: L2, r: 0.1});
    K.pipe([[3.2, 3.6, 2.0], [3.2, 3.2, 3.2], [0.4, 3.2, 4.6], [0.0, 2.95, 6]], 0.17, 'red', {parent: L2, bend: 0.5}); add(new THREE.CylinderGeometry(0.24, 0.2, 0.4, 12), 'yel', 0, 2.95, 6, {parent: L2}); 
    for (let i = 0; i < 46; i++) add(blob(0.1 + 0.16 * hash3(i, 1, 1), i, 0.25, 1.4), i % 3 ? 'gravel' : 'stone', ((x) => (Math.abs(x) < 1.3 ? x + 2.8 : x))(-9 + 18 * hash3(i, 2, 1)), 0.04, 2.8 + 10 * hash3(i, 3, 1), {parent: L2}); 
    for (const [x, z, a, c] of [[-2.6, 8.4, 0.4, 'hot'], [2.7, 7.4, 1.7, 'yel'], [-1.5, 10.2, 2.4, 'yel'], [3.2, 10, 0.9, 'hot']]) { const m = add(blob(0.55, x * 9, 0.3, 1.8, 1.2, 0.09, 0.75), c, x, 0.1, z, {parent: L2}); m.rotation.y = a; } }
  const jarF = add(new THREE.CylinderGeometry(0.52, 0.52, 1, 24), 'fuel', 0, 0.5, 6, {parent: L2, cast: false, mat: {emissive: 1, ei: 0.35, smooth: true}}), jet = add(new THREE.CylinderGeometry(0.07, 0.09, 1, 8), 'fuel', 0, 1, 6, {parent: L2, cast: false, mat: {emissive: 1, ei: 0.35}});
  const gm = new THREE.MeshStandardMaterial({color: '#e8f6fb', transparent: true, opacity: 0.26, roughness: 0.1, depthWrite: false, side: THREE.DoubleSide}); const jg = add(new THREE.CylinderGeometry(0.6, 0.6, 2.2, 28, 1, true), 'white', 0, 1.12, 6, {parent: L2, material: gm, cast: false}); jg.userData.noLine = true; jg.renderOrder = 5;
  add(new THREE.TorusGeometry(0.6, 0.05, 8, 28).rotateX(H), 'white', 0, 2.22, 6, {parent: L2}); add(new THREE.TorusGeometry(0.58, 0.06, 8, 28).rotateX(H), 'white', 0, 0.07, 6, {parent: L2}); for (let i = 1; i < 5; i++) box(0.22, 0.04, 0.03, 'dark', 0.12, 0.12 + i * 0.38, 6.6, {parent: L2, r: 0.005, cast: false});

  const place = (m, P, s) => { const [x, z, th] = P.pose(s); m.position.set(x, 0, z); m.rotation.y = th; };
  return {wins: K.wins, lamps: K.lamps, animate: (q) => {
    const t = q.t ?? 0, loc = Math.round(q.loc ?? 0), on = (v) => (v ?? 0) > 0.002;
    L0.visible = loc === 0; L1.visible = loc === 1; L2.visible = loc === 2; L3.visible = loc === 3;
    if (loc === 0) {
      sgn.visible = on(q.sg);
      hero.visible = q.h !== undefined && q.h >= 0; if (hero.visible) place(hero, PATH.L, q.h);
      tk.visible = on(q.tk); const fu = cl(q.fu ?? 1); tf.scale.y = Math.max(0.01, 0.6 * fu); tf.position.y = 0.62 + 0.3 * fu;
      const blk_ = on(q.bl) && (t * 1.5) % 1 < 0.55; bls.forEach((m) => { m.visible = blk_; });
      const [hx, hz] = hero.visible ? PATH.L.pose(q.h) : [0, 0]; puff.forEach((m, i) => { const u = ((t * 0.42 + i / puff.length) % 1 + 1) % 1, k = cl((q.sm ?? 0) * 1.0); m.visible = hero.visible && k > 0.02; m.position.set(hx + 0.6 + u * 1.3 + 0.18 * Math.sin(i * 2.3 + t), 0.4 + u * 1.5, hz + 2.75 + u * 2.6); m.scale.setScalar(k * (0.22 + u * 0.75) * cl((1 - u) * 4)); m.rotation.set(i, u + i, 0); });
      const cn = Math.round(q.cn ?? 0), P = Math.round(q.cp ?? 0) ? PATH.O : PATH.R; conv.forEach((m, i) => { const s = (q.c ?? 0) - i * (q.cg ?? 9); m.visible = i < cn && s > 0.5 && s < P.len - 1; if (m.visible) { place(m, P, s); m.scale.setScalar(q.big ?? 1); } });
      stream.forEach(({m, x, i, l}) => { const Ln = 140, v = l ? 9.5 : 8, u = ((t * v + i * 10 + 2.6 * hash3(i, l, 3) + l * 4) % Ln + Ln) % Ln, z = -92 + u; m.visible = on(q.tr); m.position.set(x, 0, z); m.scale.setScalar(Math.max(1e-3, sm(cl(u / 6)) * sm(cl((Ln - u) / 6)))); });
      ews.forEach((m) => { m.visible = on(q.ew); });
      que.forEach((m, i) => { const k = cl((q.qu ?? 0) * 1.7 - i * 0.11), e = 1 - (1 - k) ** 2.4; m.visible = k > 0; m.position.set(1, 0, 9.0 + i * 3.5 + (1 - e) * 48); });
      drawC(cL, q.dl ?? 0, q.cs ?? 1); drawC(cO, q.dr ?? 0, q.cs ?? 1);
      const cu = cl(q.cu ?? 0); cube.visible = cu > 0.002; pk.visible = !cube.visible; cm.scale.y = SC * cu; ctop.position.y = SC * cu + 0.06; rings.forEach((m, i) => { m.visible = SC * cu > (i + 1) * SC / 11 + 0.1; });
      par.forEach((g, i) => { const k = cl(((q.pa ?? 0) * 7 - i) * 1.0), e = k < 1 ? 1 - (1 - k) ** 3 : 1; g.visible = k > 0; g.scale.setScalar(Math.max(1e-3, sm(k * 3))); g.position.z = lerp(3.4, 5.0, e); g.position.y = 0.16 + 1.5 * 4 * k * (1 - k) * 0.5 + 0.9 * (1 - k); });
      wrn.forEach((g, i) => { const k = sm(cl((q.dg ?? 0) * 5 - i * 1.15)); g.visible = k > 0.01; g.scale.setScalar(Math.max(1e-3, k)); g.position.y = 1.0 * k + 0.1; });
    }
    if (loc === 1) setLot(q.go ?? 0);
    if (loc === 3) FX.forEach((x, i) => { const d = i ? 3.4 + (9 - i) * 2.05 : 5, z0 = 9, run = (q.fan ?? 0) * 32, st = d - 1.6, r = 1.6, arc = r * H, dir = i ? 1 : -1, zc = z0 - d; let px = x, pz = z0, th = 0; if (run < st) pz = z0 - run; else if (run < st + arc) { const a = (run - st) / r; px = x + dir * r * (1 - Math.cos(a)); pz = z0 - st - r * Math.sin(a); th = -dir * a; } else { px = x + dir * (r + run - st - arc); pz = zc; th = -dir * H; }
      FT_[i].position.set(px, 0, pz); FT_[i].rotation.y = th; const a = str[i][0], b = str[i][1], y1 = Math.min(run, d); a.visible = run > 0.05; a.scale.set(0.4, 1, Math.max(0.01, y1)); a.position.set(x, 0.05 + i * 0.002, z0 - y1 / 2); const w = Math.abs(px - x); b.visible = run > st + arc; b.scale.set(w, 1, 0.4); b.position.set(x + dir * w / 2, 0.05 + i * 0.002, zc); });
    if (loc === 2) { const k = cl(q.jar ?? 0), h = 1.75 * k; jarF.visible = k > 0.005; jarF.scale.y = Math.max(0.01, h); jarF.position.y = 0.1 + h / 2; const f = cl(q.jet ?? 0); jet.visible = f > 0.02; const a = 2.78, b = 0.1 + h; jet.scale.set(f, a - b, f); jet.position.y = (a + b) / 2; }
  }};
}
