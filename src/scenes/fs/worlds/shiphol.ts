// @ts-nocheck
// Мир «аэропорт на дне озера» (27.12, «Хм, интересно!», Ф4 «выключи это»): Схипхол. 1 ед. = 2 м, срез земли z = 0.
// Слева старая земля и кольцевой канал на дамбе (вода на 2.6 выше поля), справа дно озера: полоса, самолёт, канава, тюльпаны.
// q: old — озеро 16 века (0/1), er — шторм съедает берег; ap — аэропорт; st — паровые насосы на дамбе; ho — дом «продаётся»;
//    lvl — вода на дне (−1.25 канавы … 2.5 до иллюминаторов); wa — волны; pu — насос работает; se — вода сочится снизу; gw — уровень грунтовых вод;
//    wet — поля раскисли; po — 40 бассейнов на срезе; sh — корабли; fi — пушки; lp — посадка самолёта 0..1; rain; mud — голое дно
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeKit, rnd, sm, lerp, vnoise, hash3, house} from '../kit';
import {tipSecs, loftGeo, mainSecs} from './zagib';

export const NEAR = 1.5;
export const SKYFOLLOW = true;
const cl = (x) => Math.min(1, Math.max(0, x));
const NEW = [[-400, 2.9], [-14.6, 2.9], [-13.6, 0.9], [-8.6, 0.9], [-7.5, 3.3], [-5.9, 3.3], [-2.8, 0], [10.9, 0], [11.4, -1.6], [12.3, -1.6], [12.8, 0], [400, 0]];
const pl = (L, x) => { for (let i = 1; i < L.length; i++) if (x <= L[i][0]) { const [a, b] = L[i - 1], [c, d] = L[i]; return lerp(b, d, (x - a) / (c - a)); } return 0; };
const edge = (er, z) => lerp(-1.5, -12.6, er) + 1.6 * Math.sin(z * 0.16 + 1) * cl(-z / 6);
const S = (x, z, old, er) => {
  const n = 0.12 * (vnoise(x * 0.4 + 40, 3, z * 0.4 + 60) - 0.5) * cl(-z);
  if (!old) return pl(NEW, x) + n;
  const e = edge(er, z); return x < e ? 3.2 + n : x < e + 1.2 ? lerp(3.2, 1.2, (x - e) / 1.2) : lerp(1.2, 0, cl((x - e - 1.2) / 5)) + n * 2;
};
const wave = (x, z, t) => 0.6 * Math.sin(x * 0.55 + z * 0.25 - t * 1.8) + 0.4 * Math.sin(x * 0.23 - z * 0.4 + t * 1.1);
const PX = 5.0, PY = 2.3, PZ = -13, PR = 2.62; // стоящий самолёт

export const T = {
  canal: [-9.6, 2.6, 0], boat: [-10.8, 5.2, -4], pump: [-0.9, -2.6, 0.5], pipe: [-4.2, 2.5, 0.6], ditch: [11.8, -0.6, 0.1], tunnel: [3.2, -4.4, 0], win: [2.2, 2.6, -5.2], wheel: [2.6, 0.7, -5.6],
  gate: [-17, 8.4, -9.5], steam: [-5.6, 7.2, -6.4], wreck: [6.4, 1.6, -5], tower: [16.5, 24, -44], sale: [6.9, 2.4, -4.5], fleet: [6, 6, -16], field: [1.6, 3.2, -6],
};
export const ORBITS = {hook: {c: [1.8, 0.9, -8], r: [33, 30], h: [10, 6.5], a: [40, -4], fov: 48}};
export const CAMS = {
  h0: {pos: [23.01, 10.9, 17.28], look: [1.8, 0.9, -8], fov: 48},
  b0: {pos: [-1, 6.2, 31], look: [-2.9, 2.9, -6], fov: 56}, b1: {pos: [-2, 5, 29], look: [-3.0, 2.7, -6], fov: 55},
  p0: {pos: [0.4, 1.8, 17], look: [-1.4, -0.3, -1], fov: 48}, p1: {pos: [1.2, 1.2, 12.5], look: [0.1, -0.5, -1], fov: 48},
  s0: {pos: [2.6, 2.5, 33], look: [1.4, -4.6, -2], fov: 50}, s1: {pos: [2.2, 3.5, 34], look: [1.2, -4.4, -2], fov: 50},
  m1: {pos: [12.5, 7.5, 21], look: [8.6, -1.4, -8], fov: 50}, y1: {pos: [10.5, 3.4, 13], look: [2.8, 0.7, -8], fov: 50},
  l1: {pos: [7, 13, 33], look: [0.6, 0.2, -10], fov: 50}, i1: {pos: [6.6, 4.4, 10], look: [2.6, 1.9, -8], fov: 46},
  o0: {pos: [10, 4.6, 19], look: [5, 3.6, -10], fov: 50}, o1: {pos: [6, 7, 23], look: [6.4, 2.8, -12], fov: 50},
  w1: {pos: [-3, 9, 28], look: [-7.5, 1.0, -8], fov: 50}, g1: {pos: [-5, 6.2, 17], look: [-14, 4.2, -9], fov: 52},
  t0: {pos: [6, 7.5, 27], look: [-2.6, 2.6, -8], fov: 50}, t1: {pos: [5, 8.5, 28], look: [-1.4, 1.8, -9], fov: 50}, d1: {pos: [8, 5.5, 20], look: [2.5, -0.2, -8], fov: 50},
  a0: {pos: [9, 4.6, 24], look: [3.6, 1.6, -14], fov: 48}, a1: {pos: [8, 4.2, 17], look: [3.4, 1.0, -10], fov: 48}, n1: {pos: [0.8, 2.6, 19], look: [-1.8, -0.4, -2], fov: 48},
  z0: {pos: [-3, 25, 44], look: [4, 1, -22], fov: 50}, z1: {pos: [0, 21, 40], look: [4, 1, -20], fov: 50},
  q0: {pos: [9, 5, 18], look: [3.8, 1.2, -8], fov: 48}, q1: {pos: [7, 5.6, 20], look: [2.6, 0.9, -8], fov: 48},
  cover: {pos: [15, 8, 24], look: [0.2, 0.2, -8], fov: 48},
};

const GL = `varying vec3 vW; uniform float uT, uG, uWa, uAp, uOld, uLv, uSt;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }`;
// самолёт одной сеткой с цветами вершин (нос к −z)
function planeGeo(tail) {
  const L = [], P = (g, hex) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k); const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.computeVertexNormals(); L.push(g); };
  const f = [[0.02, -9.9], [0.32, -9.65], [0.62, -9.1], [0.86, -8.2], [0.95, -7.0], [0.95, 4.2], [0.84, 6.0], [0.6, 7.8], [0.32, 9.2], [0.1, 9.85], [0.01, 9.9]];
  { const g = new THREE.LatheGeometry(f.map(([r, z]) => new THREE.Vector2(r, z)), 24); g.rotateX(Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (z > 4.2) p.setY(i, p.getY(i) + 0.55 * sm((z - 4.2) / 5.7)); if (z < -8) p.setY(i, p.getY(i) - 0.22 * sm((-z - 8) / 1.9)); } P(g, '#fbfaf6'); }
  { const s = new THREE.Shape(); s.moveTo(5.7, 0.85); s.lineTo(8.6, 4.3); s.lineTo(9.75, 4.3); s.lineTo(9.25, 0.85); s.closePath(); const g = new THREE.ExtrudeGeometry(s, {depth: 0.16, bevelEnabled: false}); g.translate(0, 0, -0.08); g.rotateY(-Math.PI / 2); P(g, tail); }
  const bx = (w, h, d, x, y, z, hex) => P(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex);
  for (const s of [-1, 1]) {
    P(loftGeo([0, 1].map((u) => [lerp(0.3, 3.6, u), lerp(0.62, 0.95, u), 0.1, lerp(7.3, 9.1, u), lerp(1.9, 0.75, u)]), s), '#dfe4ea'); P(loftGeo(mainSecs(), s), '#dfe4ea'); P(loftGeo(tipSecs(1, 1), s), tail);
    const e = new THREE.LatheGeometry([[0.36, -1.0], [0.46, -0.98], [0.52, -0.6], [0.5, 0.3], [0.36, 1.0], [0.3, 1.0]].map(([r, z]) => new THREE.Vector2(r, z)), 16); e.rotateX(Math.PI / 2); e.translate(s * 2.9, -0.95, -2.35); P(e, tail);
    P(new THREE.CircleGeometry(0.42, 16).rotateY(Math.PI).translate(s * 2.9, -0.95, -3.2), '#3b414c'); bx(0.14, 0.5, 1.5, s * 2.9, -0.45, -1.35, '#dfe4ea');
    for (let i = 0; i < 26; i++) bx(0.06, 0.22, 0.17, s * 0.94, 0.24, -6.6 + i * 0.42, '#33415a');
    P(new THREE.BoxGeometry(0.06, 0.24, 0.55).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, s * 0.62, s * 0.5))).translate(s * 0.48, 0.42, -8.92), '#33415a');
    for (const [y, h] of [[0.02, 0.05]]) bx(0.05, 1.05, 0.62, s * 0.945, y, -7.4, '#c9d2db');
  }
  bx(1.5, 0.5, 4.4, 0, -0.68, -0.6, '#cfd6dd'); P(new THREE.BoxGeometry(0.5, 0.2, 0.06).rotateX(0.75).translate(0, 0.46, -9.1), '#33415a');
  for (const [x, z] of [[-1.35, 0.9], [1.35, 0.9], [0, -7.4]]) { P(new THREE.CylinderGeometry(0.07, 0.07, 1.0, 8).translate(x, -1.3, z), '#98a3ae'); for (const s of [-1, 1]) P(new THREE.CylinderGeometry(0.32, 0.32, 0.18, 14).rotateZ(Math.PI / 2).translate(x + s * 0.2, -1.78, z), '#2e3038'); }
  return mergeGeometries(L);
}
const tint = (g, hex) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k); const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.computeVertexNormals(); return g; };
// корпус лодки/корабля: сечения вдоль x
const hullGeo = (L, B, H, sheer) => { const n = 12, P = [], I = [], R = [[-1, 1], [-0.86, 0.35], [-0.45, 0.02], [0, -0.05], [0.45, 0.02], [0.86, 0.35], [1, 1]]; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, w = Math.pow(1 - Math.pow(Math.abs(u), u > 0 ? 2.2 : 5), 0.7) * B / 2, up = sheer * u * u; for (const [a, b] of R) P.push(u * L / 2 * (0.86 + 0.14 * b), b * H + up * (0.4 + 0.6 * b), a * Math.max(0.02, w)); }
  const m = R.length; for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + 1, c = a + m, d = c + 1; I.push(a, b, c, b, d, c); } for (let i = 0; i < n; i++) { const a = i * m, b = a + m - 1, c = a + m, d = c + m - 1; I.push(a, c, b, b, c, d); } for (let j = 1; j < m - 1; j++) I.push(0, j + 1, j);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g; };
const triG = (a, b, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); return g; };
const yachtGeo = (hex) => mergeGeometries([tint(hullGeo(4.2, 1.5, 0.75, 0.25), hex), tint(new THREE.BoxGeometry(1.5, 0.4, 0.8).translate(-0.3, 0.95, 0), '#fbf6ec'), tint(new THREE.CylinderGeometry(0.05, 0.07, 5.6, 6).translate(0.35, 3.5, 0), '#a8774f'), tint(triG([0.25, 6.1, 0], [0.25, 1.35, 0], [-1.15, 1.45, 1.75]), '#fffdf6'), tint(triG([0.45, 5.6, 0], [2.0, 1.1, 0], [0.75, 1.3, 1.3]), '#f3e6cf')]);
const sailG = (w, h, x, y) => { const g = new THREE.PlaneGeometry(w, h, 4, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.28 * w * (1 - (p.getX(i) / (w / 2)) ** 2) * 0.6 + 0.12 * h * (1 - (p.getY(i) / (h / 2)) ** 2)); g.rotateY(Math.PI / 2); return g.translate(x, y, 0); };
const shipGeo = (f1, f2) => { const L = [tint(hullGeo(7.6, 2.2, 1.5, 0.55), '#7a4d31'), tint(hullGeo(7.7, 2.26, 0.4, 0.5).translate(0, 0.95, 0), '#d9a441'), tint(new THREE.BoxGeometry(1.9, 1.0, 1.7).translate(-2.7, 2.2, 0), '#8c5a38'), tint(new THREE.BoxGeometry(1.2, 0.6, 1.3).translate(2.4, 1.95, 0), '#8c5a38'), tint(new THREE.CylinderGeometry(0.05, 0.1, 2.6, 6).rotateZ(-1.15).translate(4.4, 2.5, 0), '#6e4a33')];
  for (const [x, h] of [[-2.2, 5.2], [0.1, 7.2], [2.2, 6]]) { L.push(tint(new THREE.CylinderGeometry(0.07, 0.12, h, 6).translate(x, 1.4 + h / 2, 0), '#6e4a33')); L.push(tint(sailG(h * 0.42, h * 0.36, x + 0.1, 1.4 + h * 0.4), '#f4ead2')); L.push(tint(sailG(h * 0.32, h * 0.26, x + 0.1, 1.4 + h * 0.76), '#fbf4e2')); L.push(tint(new THREE.BoxGeometry(0.9, 0.24, 0.05).translate(x - 0.45, 1.45 + h, 0), f1)); L.push(tint(new THREE.BoxGeometry(0.9, 0.2, 0.05).translate(x - 0.45, 1.23 + h, 0), f2)); }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) L.push(tint(new THREE.BoxGeometry(0.26, 0.24, 0.1).translate(-1.7 + i * 0.8, 0.8, s * 1.0), '#2e2622')); return mergeGeometries(L); };

export function build(scene, sky) {
  const K = makeKit(scene, {pump: '#3f7fd0', steel: '#aab4be', red: '#e0402f', green2: '#4fbf5a', concrete: '#c9c6be', conc2: '#a9a59c', train: '#f7c531', blueT: '#2b4f9a', brick2: '#a9553f', brickD: '#8a4234', spire: '#6b4a4a', plaster: '#fbf1df', termW: '#e8e3d8', termG: '#7fb3d0', foam: '#e8f6fb', wreck: '#6a4c38', wind: '#7a5a44', thatch: '#8f7a5a', sale: '#ffd54a'});
  const {add, box, cyl, cloud, M, blob, tree} = K;
  const sun = scene.children.find((o) => o.isDirectionalLight && o.castShadow);
  if (sun) { const c = sun.shadow.camera; c.left = -42; c.right = 42; c.top = 42; c.bottom = -42; c.near = 1; c.far = 300; c.updateProjectionMatrix(); sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.1; }
  if (scene.fog) { scene.fog.near = 80; scene.fog.far = 330; }
  const o4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), e3 = new THREE.Euler(), tc = new THREE.Color(), tc2 = new THREE.Color(), C3 = (h) => new THREE.Color(h);
  const put = (im, i, x, y, z, s, rx = 0, ry = 0, rz = 0) => { const Z = Array.isArray(s) ? s : [s, s, s]; im.setMatrixAt(i, o4.compose(v3.set(x, y, z), q0.setFromEuler(e3.set(rx, ry, rz)), s3.set(Z[0], Z[1], Z[2]))); };
  const inst = (geo, material, n, cast = true, parent = scene) => { const im = new THREE.InstancedMesh(geo, material, n); im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false; parent.add(im); return im; };
  const VM = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1}), VMD = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide});
  const grp = (p = scene) => { const g = new THREE.Group(); p.add(g); return g; };
  const cloudG = grp(sky); [[-60, 78, -230, 7, 3], [36, 96, -250, 8, 11], [95, 70, -220, 6, 21], [-12, 122, -260, 6, 31], [10, 58, -270, 6, 41]].forEach((c) => cloud(cloudG, ...c));
  const newG = grp(), apG = grp(), oldG = grp(), stG = grp(), hoG = grp();

  // ── поверхность земли
  const xs = []; { let x = 0, s = 0.75; const R = []; while (x < 330) { if (x > 24) s *= 1.18; x += s; R.push(x); } const Lx = []; x = 0; s = 0.55; while (x < 330) { if (x > 24) s *= 1.18; x += s; Lx.push(-x); } xs.push(...Lx.reverse(), 0, ...R); for (const [a] of NEW.slice(1, -1)) { let b = 0; xs.forEach((v, i) => { if (Math.abs(v - a) < Math.abs(xs[b] - a)) b = i; }); xs[b] = a; } xs.sort((a, b) => a - b); }
  const zs = [0]; { let z = 0, s = 1; while (z < 300) { if (z > 40) s *= 1.14; z += s; zs.push(-z); } }
  const nx = xs.length, nz = zs.length, N = nx * nz, gp = new Float32Array(N * 3), gc = new Float32Array(N * 3), gi = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; gp[k * 3] = xs[i]; gp[k * 3 + 2] = zs[j]; }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; gi.push(a, b, c, b, d, c); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3)); gg.setAttribute('color', new THREE.BufferAttribute(gc, 3)); gg.setIndex(gi);
  const land = new THREE.Mesh(gg, VM); land.receiveShadow = true; land.frustumCulled = false; scene.add(land);
  const cA = C3('#8fc05a'), cB = C3('#a3c964'), cMud = C3('#b39a72'), cMud2 = C3('#9b8160'), cWet = C3('#6f6a48'), cSand = C3('#d9c08a'), cDirt = C3('#8a6a4c');
  const TUL = ['#e2483c', '#f4c22e', '#ef7fa8', '#fbf3e4', '#a65fc0', '#f08a3a'].map(C3);
  let lk = '';
  const landUpd = (old, er, mud, wet) => { const key = [old, er, mud, wet].map((v) => v.toFixed(4)).join('_'); if (key === lk) return; lk = key;
    for (let k = 0; k < N; k++) { const x = gp[k * 3], z = gp[k * 3 + 2], y = S(x, z, old, er); gp[k * 3 + 1] = y; const n = vnoise(x * 0.3 + 50, 1, z * 0.3 + 80); tc.copy(cA).lerp(cB, n);
      const low = old ? x > edge(er, z) + 0.1 : x > -3.4; if (low) { tc2.copy(cMud).lerp(cMud2, n); tc.lerp(tc2, old ? 1 : mud); if (!old && mud < 0.5) tc.lerp(cWet, wet * 0.75 * (0.6 + 0.4 * n)); }
      if (old && low && y > 0.6) tc.copy(cDirt); if (!old && x > -13.7 && x < -8.5) tc.copy(cSand); if (!old && x > 10.8 && x < 12.9 && y < -0.2) tc.copy(cMud2);
      gc[k * 3] = tc.r; gc[k * 3 + 1] = tc.g; gc[k * 3 + 2] = tc.b; }
    gg.attributes.position.needsUpdate = gg.attributes.color.needsUpdate = true; };

  // ── срез земли (шейдер): дёрн, глина с ракушками, торф, песок с водой; дыры — колодец насоса и тоннель поезда
  const U = {uT: {value: 0}, uG: {value: -9}, uWa: {value: 0}, uAp: {value: 1}, uOld: {value: 0}, uLv: {value: 0}, uSt: {value: 0}};
  let hk_ = 0; const hook = (m, frag, vert = '') => { const id = 'ship' + hk_++; m.customProgramCacheKey = () => id; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float dp; varying float vD; ${GL}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvD = dp; vW = (modelMatrix * vec4(position, 1.)).xyz;${vert}`); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vD; ${GL}`).replace('#include <color_fragment>', `#include <color_fragment>\n${frag}`); }; return m; };
  const FX = xs.filter((x) => Math.abs(x) < 75), NF = 10;
  const strip = (F) => { const P = new Float32Array(F.length * (NF + 1) * 3), D = new Float32Array(F.length * (NF + 1)), Nn = [], I = []; F.forEach((x, i) => { for (let j = 0; j <= NF; j++) { P[(i * (NF + 1) + j) * 3] = x; Nn.push(0, 0, 1); } }); for (let i = 0; i < F.length - 1; i++) for (let j = 0; j < NF; j++) { const a = i * (NF + 1) + j, b = a + NF + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('dp', new THREE.BufferAttribute(D, 1)); g.setIndex(I); return g; };
  const setStrip = (g, F, lo, hi) => { const p = g.attributes.position.array, d = g.attributes.dp.array; F.forEach((x, i) => { const a = lo(x), b = Math.max(a, hi(x)); for (let j = 0; j <= NF; j++) { const k = i * (NF + 1) + j, y = lerp(a, b, j / NF); p[k * 3 + 1] = y; d[k] = b - y; } }); g.attributes.position.needsUpdate = g.attributes.dp.needsUpdate = true; };
  const soilM = hook(new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 1}), `
    vec2 p = vW.xy; if (uOld < .5 && uSt < .5 && p.x > -1.95 && p.x < .15 && p.y > -3.5) discard; if (uAp > .5) { vec2 b = abs(p - vec2(6.1, -4.95)) - vec2(3.2, 1.45); if (length(max(b, 0.)) + min(max(b.x, b.y), 0.) < .25) discard; }
    float dn = vD + .3 * (vn(p * .8) - .5), y = p.y + .35 * sin(p.x * .21) + .3 * (vn(p * .5) - .5);
    vec3 clay = mix(vec3(.60, .56, .50), vec3(.52, .50, .47), vn(p * vec2(.4, 2.2))), peat = vec3(.36, .26, .20) * (.9 + .25 * vn(p * vec2(1., 5.))), sand = vec3(.90, .77, .52) * (.92 + .12 * vn(p * vec2(.7, 3.)));
    vec3 c = mix(clay, peat, smoothstep(-3.0, -3.1, y)); c = mix(c, sand, smoothstep(-6.9, -7.05, y)); c = mix(c, vec3(.74, .60, .42) * (.94 + .1 * vn(p * 2.)), smoothstep(-13.2, -13.4, y));
    float gr = h21(floor(p * 5.)); c *= 1. - .10 * step(.93, gr); 
    c = mix(vec3(.36, .25, .17), c, smoothstep(.42, .52, dn));
    float w = smoothstep(.12, -.12, p.y - uG - .18 * sin(p.x * .9 + uT * 1.3)); c = mix(c, c * vec3(.50, .74, .98) + vec3(.02, .07, .13), w * .8); c = mix(c, vec3(.62, .86, .98), smoothstep(.16, .05, abs(p.y - uG - .18 * sin(p.x * .9 + uT * 1.3))) * .75);
    diffuseColor.rgb = c;`);
  const soilG = strip(FX), soil = new THREE.Mesh(soilG, soilM); soil.receiveShadow = true; soil.frustumCulled = false; scene.add(soil);
  // ракушки и остов корабля в глине — под полосой
  for (let i = 0; i < 34; i++) { const x = -14 + i * 0.95 + hash3(i, 1, 2) * 0.6, y = -1.1 - hash3(i, 3, 4) * 1.5; if (x > -2.4 && x < 0.6 || x > 10.6 && x < 13.2 || x < -7) continue; const m = add(new THREE.SphereGeometry(0.13 + 0.09 * hash3(i, 5, 6), 8, 5, 0, Math.PI), 'white', x, y, 0.02, {cast: false}); m.scale.z = 0.4; m.rotation.z = i; }
  { const g = grp(); g.position.set(4.6, -2.45, 0.05); g.rotation.z = -0.12; box(4.4, 0.16, 0.14, 'wreck', 0, 0, 0, {parent: g}); for (let i = 0; i < 8; i++) { const h = 1.35 - 0.05 * (i - 3.5) ** 2; box(0.13, h, 0.12, 'wreck', -1.95 + i * 0.56, h / 2, 0, {parent: g, rot: [0, 0, (i - 3.5) * -0.05]}); } }

  for (let i = 0; i < 60; i++) { const x = -22 + 44 * hash3(i, 11, 2), y = -7.6 - 9 * hash3(i, 12, 2), R = 0.16 + 0.3 * hash3(i, 13, 2) ** 2; const m = add(blob(R, i, 0.2, 1.4, 1.3, 0.85, 0.35, 1), i % 3 ? 'stone' : 'rock', x, y, 0, {cast: false}); m.rotation.z = i; }
  // ── вода: дно озера, канал, торцы
  const wv = '\ntransformed.y += uWa * (.6 * sin(vW.x * .55 + vW.z * .25 - uT * 1.8) + .4 * sin(vW.x * .23 - vW.z * .4 + uT * 1.1)); vW.y = transformed.y;';
  const wtex = `vec2 p = vW.xz; float n = vn(p * vec2(.25, .6) + uT * .12); vec3 c = mix(vec3(.13, .42, .62), vec3(.25, .58, .77), n); c = mix(c, vec3(.78, .92, .97), smoothstep(.72, .86, vn(p * vec2(.5, 1.9) + vec2(uT * .35, 0.))) * .4);`;
  const topM = hook(new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.55, flatShading: true}), `${wtex} c = mix(c, c * vec3(.75, .86, .86) + vec3(0., .02, 0.), clamp(uWa, 0., 1.)); c = mix(c, vec3(.92, .97, 1.), clamp(uWa, 0., 1.) * smoothstep(.55, .95, (vW.y - uLv) / max(.01, uWa) + .35 * (vn(p * 1.5 + uT) - .5))); diffuseColor.rgb = c;`, wv);
  const mkTop = (x0, x1, nx_) => { const g = new THREE.PlaneGeometry(x1 - x0, 260, nx_, 150).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, -130.1); g.setAttribute('dp', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count), 1)); const m = new THREE.Mesh(g, topM); m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; };
  const topN = mkTop(-6.9, 160, 130), topO = mkTop(-22, 160, 150);
  const canM = hook(new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.55}), `${wtex} diffuseColor.rgb = c;`);
  const canal = (() => { const g = new THREE.PlaneGeometry(6.6, 260, 4, 60).rotateX(-Math.PI / 2).translate(-11.05, 2.6, -130.1); g.setAttribute('dp', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count), 1)); const m = new THREE.Mesh(g, canM); m.receiveShadow = true; newG.add(m); return m; })();
  const faceF = `vec3 c = mix(vec3(.12, .44, .66), vec3(.02, .12, .26), smoothstep(0., 2.8, vD)); c = mix(vec3(.90, .97, 1.), c, smoothstep(.05, .15, vD)); diffuseColor.rgb = c; diffuseColor.a = mix(1., .84, smoothstep(.1, .2, vD));`;
  const faceM = hook(new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, depthWrite: false}), faceF);
  const FW = FX.filter((x) => x > -23), wfG = strip(FW), wface = new THREE.Mesh(wfG, faceM); wface.position.z = -0.12; wface.renderOrder = 4; wface.frustumCulled = false; wface.userData.noLine = true; scene.add(wface);
  const FC = FX.filter((x) => x >= -14.6 && x <= -7.5), cfG = strip(FC), cface = new THREE.Mesh(cfG, faceM); setStrip(cfG, FC, (x) => pl(NEW, x), () => 2.6); cface.position.z = -0.06; cface.renderOrder = 4; cface.userData.noLine = true; newG.add(cface);

  // ── колодец насоса, труба в канал, щит
  const puG = grp(newG);
  box(2.1, 4.2, 0.2, 'conc2', -0.9, -1.4, -1.5, {parent: puG, cast: false}); for (const s of [-1, 1]) box(0.24, 4.5, 1.7, 'concrete', -0.9 + s * 1.1, -1.2, -0.68, {parent: puG}); box(2.44, 0.26, 1.7, 'concrete', -0.9, -3.55, -0.68, {parent: puG});
  const well = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1), new THREE.MeshBasicMaterial({color: '#4f9fd0', transparent: true, opacity: 0.75, depthWrite: false})); well.userData.noLine = true; well.renderOrder = 3; puG.add(well);
  const pp = [[-0.9, -2.2, 0.32], [-0.9, 1.55, 0.32], [-3.0, 1.75, 0.32], [-5.2, 4.1, 0.32], [-8.0, 4.1, 0.32], [-8.9, 2.9, 0.32]];
  const pipeM = K.pipe(pp, 0.36, 'pump', {parent: puG, bend: 0.7, n: 120, rs: 12}); const pc = pipeM.userData.curve;
  for (const u of [0.12, 0.42, 0.62, 0.86]) { const a = pc.getPointAt(u), tg = pc.getTangentAt(u); const m = add(new THREE.CylinderGeometry(0.47, 0.47, 0.16, 14), 'steel', a.x, a.y, a.z, {parent: puG}); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tg); }
  const NBd = 26, bead = inst(new THREE.SphereGeometry(0.17, 8, 6), new THREE.MeshBasicMaterial({color: '#c9efff'}), NBd, false, puG); bead.userData.noLine = true;
  const imp = grp(puG); imp.position.set(-0.9, -2.55, 0.1); cyl(0.2, 0.2, 0.5, 'steel', 0, 0, 0, {parent: imp, rot: [Math.PI / 2, 0, 0], seg: 12}); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; box(0.62, 0.26, 0.12, 'sale', Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.05, {parent: imp, rot: [0.5, 0, a]}); }
  add(new THREE.TorusGeometry(0.84, 0.09, 8, 28), 'steel', -0.9, -2.55, 0.12, {parent: puG});
  const spout = K.tube([[-8.9, 2.95, 0.3], [-9.15, 2.75, 0.28], [-9.3, 2.45, 0.25]], 0.3, 'foam', {parent: puG, n: 8, cast: false, mat: {emissive: true, ei: 0.3}});
  // щит с рубильником и лампой
  const cab = grp(puG); cab.position.set(1.75, 0, -0.45); box(1.25, 1.9, 0.5, 'steel', 0, 1.15, 0, {parent: cab, r: 0.06}); box(0.2, 0.4, 0.2, 'conc2', -0.4, 0.15, 0, {parent: cab}); box(0.2, 0.4, 0.2, 'conc2', 0.4, 0.15, 0, {parent: cab}); box(0.95, 1.25, 0.06, 'white', 0, 1.05, 0.28, {parent: cab, cast: false});
  const lev = grp(cab); lev.position.set(0, 1.0, 0.36); box(0.14, 0.72, 0.12, 'red', 0, 0.36, 0, {parent: lev}); add(new THREE.SphereGeometry(0.15, 10, 8), 'red', 0, 0.74, 0, {parent: lev}); cyl(0.13, 0.13, 0.14, 'dark', 0, 0, 0, {parent: lev, rot: [Math.PI / 2, 0, 0]});
  const lampM = new THREE.MeshBasicMaterial({color: '#4fdf5a'}); add(new THREE.SphereGeometry(0.2, 12, 8), 'white', 0, 2.28, 0, {parent: cab, material: lampM});
  // домик насосной
  const ph = grp(puG); ph.position.set(-1.0, 0, -3.0); ph.scale.setScalar(0.72); box(3.4, 2.3, 2.8, 'brick2', 0, 1.15, 0, {parent: ph}); for (const s of [-1, 1]) box(2.15, 0.16, 3.2, 'roof', s * 0.93, 2.85, 0, {parent: ph, rot: [0, 0, -s * 0.62]}); { const s = new THREE.Shape(); s.moveTo(-1.7, 0); s.lineTo(1.7, 0); s.lineTo(0, 1.2); s.closePath(); add(new THREE.ExtrudeGeometry(s, {depth: 2.7, bevelEnabled: false}), 'brick2', 0, 2.3, -1.35, {parent: ph}); } for (const s of [-1, 1]) { box(0.85, 1.05, 0.08, 'white', s * 0.85, 1.25, 1.42, {parent: ph}); box(0.65, 0.85, 0.08, 'glass', s * 0.85, 1.25, 1.47, {parent: ph, cast: false, mat: {emissive: 1, win: 1, ei: 0.9}}); }

  // ── лодки в канале и на вернувшемся озере
  const YG = [yachtGeo('#e2543f'), yachtGeo('#3f7fa8'), yachtGeo('#fbf6ec')];
  const yachts = [[-4, 0], [-15, 1], [-27, 2], [-41, 0], [-58, 1], [-80, 2]].map(([z, k], i) => { const m = new THREE.Mesh(YG[k], VMD); m.castShadow = true; newG.add(m); return {m, z, i}; });
  const lakeB = [[-3.6, -3.6, 0.5, 1], [13.8, -7, 2.4, 0], [-2.8, -27, 1.1, 2], [12, -30, 0.4, 1], [2, -42, 2.0, 0]].map(([x, z, r, k], i) => { const m = new THREE.Mesh(YG[k], VMD); m.castShadow = true; scene.add(m); return {m, x, z, r, i}; });

  for (const [x, y, z, b] of [[0.6, 2.2, 3.2, 26], [4, 5, 0, 30]]) { const l = new THREE.PointLight('#ffd9a0', b, 22, 1.6); l.position.set(x, y, z); l.userData.base = b; newG.add(l); K.lamps.push(l); }
  // ── старая земля слева: дома, мельницы, деревья
  const hs = (g0, x, z, s, ry, o = {}) => { const g = grp(g0); g.position.set(x, 2.85, z); g.scale.setScalar(s); g.rotation.y = ry; house(K, 0, -3, 2.6, {parent: g, ...o}); return g; };
  hs(newG, -19, -7, 0.62, 0.7); hs(newG, -18.6, -17, 0.62, 0.9, {wall: 'plaster'}); hs(newG, -20, -28, 0.62, 0.8); hs(newG, -18.5, -40, 0.62, 0.9, {wall: 'brick2'});
  const mill = (par, x, y, z, s) => { const g = grp(par); g.position.set(x, y, z); g.scale.setScalar(s); cyl(1.0, 1.9, 5, 'thatch', 0, 2.5, 0, {parent: g, seg: 8}); cyl(2.3, 2.3, 0.16, 'woodDark', 0, 1.7, 0, {parent: g, seg: 12}); add(new THREE.SphereGeometry(1.08, 8, 5, 0, 6.3, 0, 1.6), 'wind', 0, 5, 0, {parent: g}); const r = grp(g); r.position.set(0, 5.1, 1.35); for (let i = 0; i < 4; i++) { const b = grp(r); b.rotation.z = i * Math.PI / 2; box(0.14, 4.2, 0.12, 'woodDark', 0, 2.1, 0, {parent: b}); box(0.75, 3.1, 0.06, 'white', 0.42, 2.5, 0, {parent: b}); } return r; };
  const mills = [mill(newG, -23, 2.9, -34, 1.5), mill(newG, -30, 2.9, -58, 1.6), mill(oldG, -21, 3.2, -30, 1.5), mill(newG, 44, 0, -120, 2.4), mill(newG, 62, 0, -130, 2.4)];
  [[-16.6, -4, 1.5, 0.7, 3], [-17, -12.5, 1.6, 0.75, 9], [-16.4, -23, 1.5, 0.7, 14], [-17, -34, 1.6, 0.8, 22]].forEach(([x, z, h, c, s]) => { const t = tree(x, 2.85, z, h, c, s); newG.add(t.g); });

  // ── аэропорт
  const runT = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 2048; const g = c.getContext('2d'); g.fillStyle = '#6b7080'; g.fillRect(0, 0, 512, 2048); const r = rnd(3); for (let i = 0; i < 90; i++) { g.fillStyle = r() > 0.5 ? 'rgba(80,84,98,.35)' : 'rgba(125,130,145,.25)'; g.fillRect(r() * 512, r() * 2048, 30 + r() * 90, 60 + r() * 200); } g.fillStyle = '#f7f4ea'; g.fillRect(14, 0, 10, 2048); g.fillRect(488, 0, 10, 2048); for (let y = 330; y < 2048; y += 170) g.fillRect(246, y, 20, 100); for (let i = 0; i < 8; i++) g.fillRect(58 + i * 52 + (i > 3 ? 14 : 0), 1840, 26, 170); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; })();
  { box(12, 0.34, 118, 'asphalt', 4.4, 0.0, -60.4, {parent: apG, cast: false, r: 0.02}); const m = new THREE.Mesh(new THREE.PlaneGeometry(11.98, 117.9).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({map: runT, roughness: 1})); m.position.set(4.4, 0.19, -60.4); m.receiveShadow = true; apG.add(m); }
  for (let i = 0; i < 14; i++) for (const s of [-1, 1]) { cyl(0.1, 0.13, 0.3, 'sale', 4.4 + s * 6.25, 0.2, -2 - i * 8, {parent: apG, seg: 8, cast: false, mat: {emissive: 1, win: 1, ei: 0.8}}); }
  const PG = [planeGeo('#1f8fd6'), planeGeo('#e2543f'), planeGeo('#f0962e')];
  const plane = new THREE.Mesh(PG[0], VMD); plane.castShadow = plane.receiveShadow = true; plane.position.set(PX, PY, PZ); plane.rotation.y = PR; apG.add(plane);
  const landP = new THREE.Mesh(PG[1], VMD); landP.castShadow = landP.receiveShadow = true; landP.rotation.order = 'YXZ'; apG.add(landP);
  [[20, -37, 0.2, 1], [33, -37, -0.1, 2], [46, -37, 0.15, 0], [60, -38, 0, 1]].forEach(([x, z, r, k]) => { const m = new THREE.Mesh(PG[k], VMD); m.castShadow = true; m.position.set(x, 2.1, z); m.rotation.y = r; apG.add(m); });
  { const g = grp(apG); g.position.set(40, 0, -55); box(56, 4.6, 9, 'termW', 0, 2.3, 0, {parent: g}); for (let i = 0; i < 14; i++) box(3.4, 2.9, 0.2, 'termG', -26 + i * 4, 2.3, 4.55, {parent: g, cast: false}); box(58, 0.5, 11, 'white', 0, 4.9, 0.3, {parent: g}); box(20, 3, 6, 'termW', 6, 6.4, 0, {parent: g}); for (let i = 0; i < 5; i++) box(3.2, 1.8, 0.2, 'termG', -2 + i * 4, 6.5, 3.05, {parent: g, cast: false}); }
  { const g = grp(apG); g.position.set(16.5, 0, -44); cyl(1.0, 1.35, 20, 'white', 0, 10, 0, {parent: g, seg: 14}); cyl(2.7, 1.2, 1.8, 'termW', 0, 20.8, 0, {parent: g, seg: 14}); cyl(3.0, 2.7, 1.9, 'dark', 0, 22.6, 0, {parent: g, seg: 14}); cyl(2.6, 3.1, 0.6, 'white', 0, 23.8, 0, {parent: g, seg: 14}); cyl(0.08, 0.12, 4, 'red', 0, 26, 0, {parent: g, seg: 6}); }
  // тоннель с поездом под полосой
  { const g = grp(apG); box(7.3, 0.2, 0.2, 'conc2', 6.1, -4.95, -3.4, {parent: g}); const bk = box(7.4, 3.6, 0.2, 'conc2', 6.1, -4.95, -3.3, {parent: g, cast: false}); for (const s of [-1, 1]) { box(0.3, 3.5, 3.4, 'concrete', 6.1 + s * 3.5, -4.95, -1.68, {parent: g}); } box(7.3, 0.3, 3.4, 'concrete', 6.1, -3.33, -1.68, {parent: g}); box(7.3, 0.3, 3.4, 'concrete', 6.1, -6.57, -1.68, {parent: g});
    for (const [x, c] of [[4.55, 'train'], [7.65, 'blueT']]) { box(2.1, 2.25, 2.2, c, x, -4.95, -1.75, {parent: g, r: 0.25}); box(1.6, 0.8, 0.1, 'glassDark', x, -4.5, -0.62, {parent: g, r: 0.1, cast: false}); for (const s of [-1, 1]) { cyl(0.15, 0.15, 0.1, 'lamp', x + s * 0.72, -5.45, -0.6, {parent: g, rot: [Math.PI / 2, 0, 0], seg: 12, cast: false, mat: {emissive: 1, win: 1, ei: 1}}); box(0.12, 0.12, 3, 'dark', x + s * 0.55, -6.36, -1.6, {parent: g, cast: false}); } } }
  const tun = new THREE.Mesh(new THREE.PlaneGeometry(6.7, 1), new THREE.MeshBasicMaterial({color: '#3f93c6', transparent: true, opacity: 0.72, depthWrite: false})); tun.userData.noLine = true; tun.renderOrder = 3; apG.add(tun);
  // вещи, которые всплывают
  const fl = [[-1.6, -4.2, 'barrel', 0], [8.6, -3.4, 'red', 1], [7.2, -4.6, 'sale', 1], [9.8, -5.2, 'carBody', 1], [0.4, -3.2, 'sale', 2]].map(([x, z, c, k], i) => { const g = grp(apG); if (k === 0) cyl(0.35, 0.35, 0.9, c, 0, 0.45, 0, {parent: g, seg: 12}); if (k === 1) { box(0.95, 0.65, 0.4, c, 0, 0.36, 0, {parent: g, r: 0.08}); box(0.3, 0.12, 0.08, 'dark', 0, 0.74, 0, {parent: g}); } if (k === 2) { add(new THREE.ConeGeometry(0.3, 0.85, 10), 'hot', 0, 0.45, 0, {parent: g}); box(0.7, 0.07, 0.7, 'hot', 0, 0.04, 0, {parent: g}); } return {g, x, z, i}; });

  // ── тюльпаны справа от канавы: полосы
  const TF = []; { const r = rnd(8); for (let row = 0; row < 26; row++) for (let j = 0; j < 95; j++) { const z = -0.5 - j * 0.5 - r() * 0.2, x = 13.5 + row * 0.42 + (Math.floor(row / 3)) * 0.5; TF.push([x + (r() - 0.5) * 0.12, z, Math.floor(row / 3) % 6, 0.85 + r() * 0.3]); } }
  const tulG = mergeGeometries([new THREE.SphereGeometry(0.17, 6, 5).scale(1, 1.25, 1).translate(0, 0.72, 0)]), stemG = new THREE.ConeGeometry(0.13, 0.62, 4).translate(0, 0.31, 0);
  const tul = inst(tulG, new THREE.MeshStandardMaterial({roughness: 1, flatShading: true}), TF.length, false, newG), stem = inst(stemG, M('leaf'), TF.length, false, newG); stem.userData.noLine = tul.userData.noLine = true;
  TF.forEach(([x, z, c, s], i) => { put(tul, i, x, 0, z, s); put(stem, i, x, 0, z, s); tul.setColorAt(i, TUL[c]); });
  // даль: ряды деревьев и лоскуты полей
  { const L = [], r = rnd(12); for (let i = 0; i < 150; i++) L.push([-120 + i * 1.9 + r(), -150 - r() * 20, 1 + r() * 0.7]); const im = inst(blob(2.6, 5, 0.2, 1.4, 1, 1.1, 1), M('leafDark'), L.length, false); L.forEach(([x, z, s], i) => put(im, i, x, 2.2, z, s, 0, i)); }
  [[30, -95, 26, 16, 1], [30, -78, 26, 12, 0], [-3, -135, 30, 9, 2], [70, -90, 34, 30, 3]].forEach(([x, z, w, d, c]) => { const m = add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), 'white', x, 0.5, z, {parent: newG, cast: false, material: new THREE.MeshStandardMaterial({color: TUL[c], roughness: 1})}); });

  // ── 16 век: берег, деревня, ворота города, корабли
  const vil = [[-3.4, -7, 0.5], [-5.6, -15, 0.5], [-7.6, -5.4, 0.55], [-9.4, -21, 0.55], [-4.4, -25, 0.5], [-10.8, -12.5, 0.55]].map(([x, z, s], i) => { const g = grp(oldG); g.scale.setScalar(s); g.rotation.order = 'YXZ'; house(K, 0, -3, 2.6, {parent: g, wall: i % 2 ? 'plaster' : 'wall'}); return {g, x, z, i}; });
  { const g = grp(oldG); g.position.set(-17, 3.1, -9.5); g.rotation.y = 0.75; for (const s of [-1, 1]) { cyl(1.35, 1.5, 5.6, 'brick2', s * 2.5, 2.8, 0, {parent: g, seg: 14}); cyl(1.6, 1.6, 0.4, 'stone', s * 2.5, 5.5, 0, {parent: g, seg: 14}); add(new THREE.ConeGeometry(1.75, 3.2, 14), 'spire', s * 2.5, 7.3, 0, {parent: g}); cyl(0.05, 0.05, 1.2, 'dark', s * 2.5, 9.3, 0, {parent: g}); box(0.9, 0.4, 0.06, 'red', s * 2.5 + 0.45, 9.6, 0, {parent: g}); box(0.35, 0.8, 0.1, 'dark', s * 2.5, 3.6, 1.45, {parent: g}); } box(3.2, 4.4, 1.6, 'brick2', 0, 2.2, 0, {parent: g}); box(3.4, 0.35, 1.8, 'stone', 0, 4.5, 0, {parent: g}); for (let i = 0; i < 4; i++) box(0.5, 0.6, 1.7, 'brick2', -1.2 + i * 0.8, 4.95, 0, {parent: g}); { const s = new THREE.Shape(); s.moveTo(-0.95, 0); s.lineTo(0.95, 0); s.lineTo(0.95, 1.8); s.absarc(0, 1.8, 0.95, 0, Math.PI); s.closePath(); add(new THREE.ExtrudeGeometry(s, {depth: 0.12, bevelEnabled: false}), 'woodDark', 0, 0, 0.8, {parent: g}); } for (const s of [-1, 1]) box(9, 3, 1.1, 'brickD', s * 8.2, 1.5, -0.3, {parent: g});
    // узкие дома за стеной
    const cs = ['brick2', 'plaster', 'brickD', 'wall', 'brick', 'plaster', 'brick2']; for (let i = 0; i < 9; i++) { const h = 5.5 + 2.2 * hash3(i, 3, 3), x = -9.5 + i * 2.35, c = cs[i % 7]; box(2.2, h, 3, c, x, h / 2, -5, {parent: g}); const s = new THREE.Shape(); s.moveTo(-1.1, 0); s.lineTo(1.1, 0); s.lineTo(1.1, 0.4); s.lineTo(0.7, 0.4); s.lineTo(0.7, 1.0); s.lineTo(0.35, 1.0); s.lineTo(0.35, 1.6); s.lineTo(-0.35, 1.6); s.lineTo(-0.35, 1.0); s.lineTo(-0.7, 1.0); s.lineTo(-0.7, 0.4); s.lineTo(-1.1, 0.4); s.closePath(); add(new THREE.ExtrudeGeometry(s, {depth: 3, bevelEnabled: false}), c, x, h, -6.5, {parent: g}); for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) box(0.5, 0.8, 0.1, 'glass', x - 0.45 + a * 0.9, h - 1.2 - b * 1.6, -3.45, {parent: g, cast: false, mat: {emissive: 1, win: 1, ei: 0.7}}); } cyl(0.9, 1.1, 11, 'brickD', 4, 5.5, -10, {parent: g, seg: 8}); add(new THREE.ConeGeometry(1.2, 4.5, 8), 'spire', 4, 13.2, -10, {parent: g}); }
  const SG = [shipGeo('#e8873a', '#f7f2e6'), shipGeo('#d8392e', '#f2c531')];
  const SP = [[], []]; { const near = [[3.4, -5.5, 0.35, 0], [11.5, -8, 2.75, 1], [4.2, -17, 0.2, 0], [13.5, -20, 3.4, 1], [2, -31, 0.35, 0], [14, -34, 3.0, 1]]; near.forEach(([x, z, r, k]) => SP[k].push([x, z, r])); const r = rnd(31); for (let i = 0; i < 50; i++) { const k = i % 2; SP[k].push([(k ? 17 : -9) + ((i >> 1) % 5) * (k ? 9 : 5) + r() * 4, -50 - (i >> 1) * 5 - r() * 4, k ? 3 + r() : r() * 0.7]); } }
  const ships = SP.map((L, k) => inst(SG[k], VMD, L.length, true, oldG));
  const NP = 90, puff = inst(new THREE.IcosahedronGeometry(1, 2), M('smoke', {emissive: true, ei: 0.35, smooth: true}), NP, false, oldG), flash = inst(new THREE.IcosahedronGeometry(0.34, 0), new THREE.MeshBasicMaterial({color: '#ffb03a'}), NP / 3, false, oldG); puff.userData.noLine = true; flash.userData.noLine = true;

  // ── паровые насосные (Крукиус): круглая башня с зубцами, коромысла, труба
  const beams = [], spouts = [];
  const station = (x, y, z, s, ry) => { const g = grp(stG); g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.y = ry; cyl(2.7, 2.9, 6.4, 'brick2', 0, 1.6, 0, {parent: g, seg: 18}); cyl(2.95, 2.95, 0.35, 'stone', 0, 4.6, 0, {parent: g, seg: 18}); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; box(0.6, 0.7, 0.35, 'brick2', Math.sin(a) * 2.7, 5.1, Math.cos(a) * 2.7, {parent: g, rot: [0, a, 0]}); } cyl(2.4, 2.4, 0.5, 'dark', 0, 4.8, 0, {parent: g, seg: 18});
    for (let i = 0; i < 6; i++) { const a = -1.5 + i * 0.6, p = grp(g); p.rotation.y = a; box(0.75, 1.5, 0.12, 'dark', 0, 2.2, 2.72, {parent: p, cast: false}); const b = grp(p); b.position.set(0, 3.7, 2.6); box(0.3, 0.42, 5.6, 'dark', 0, 0, 0.6, {parent: b}); box(0.36, 0.5, 0.3, 'sale', 0, 0, 3.4, {parent: b}); beams.push({b, i}); const rod = cyl(0.07, 0.07, 1, 'steel', 0, 0, 5.8, {parent: p, seg: 6}); cyl(0.5, 0.5, 5, 'steel', 0, -2.0, 5.8, {parent: p, seg: 12, mat: {side: THREE.DoubleSide}}); beams[beams.length - 1].rod = rod; }
    const ch = [-1.6, -3.6]; cyl(0.55, 0.85, 9.5, 'brickD', ch[0], 3.6, ch[1], {parent: g, seg: 12}); cyl(0.75, 0.62, 0.5, 'stone', ch[0], 8.4, ch[1], {parent: g, seg: 12}); const w = new THREE.Vector3(ch[0], 8.7, ch[1]).applyEuler(new THREE.Euler(0, ry, 0)).multiplyScalar(s).add(new THREE.Vector3(x, y, z)); spouts.push(K.smoke(w.x, w.y, w.z, 9, 1.9 * s)); };
  station(-6.7, 3.3, -8, 0.9, 1.35); station(-6.7, 3.3, -44, 1.0, 1.2); station(26, 1.8, -40, 1.0, -0.6); { const m = cyl(6, 9, 3, 'grass', 26, 0.9, -41, {parent: stG, seg: 16}); }
  // на голом дне: остов, якорь, севшая лодка
  { const g = grp(stG); g.position.set(6.4, 0, -5.2); g.rotation.set(0.12, 0.5, 0.1); box(5.6, 0.2, 0.22, 'wreck', 0, 0.12, 0, {parent: g}); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) K.tube([[-2.4 + i * 0.68, 0.1, 0], [-2.4 + i * 0.68, 0.45, s * 0.75], [-2.4 + i * 0.68, 1.75 - 0.06 * (i - 3.5) ** 2, s * 1.0]], 0.09, 'wreck', {parent: g, n: 8, rs: 6}); }
  { const g = grp(stG); g.position.set(0.8, 0.35, -2.6); g.rotation.set(-0.9, 0.4, 0.3); cyl(0.09, 0.09, 2.2, 'dark', 0, 0.9, 0, {parent: g}); add(new THREE.TorusGeometry(0.75, 0.1, 6, 14, Math.PI), 'dark', 0, 0.55, 0, {parent: g, rot: [0, 0, Math.PI]}); box(1.1, 0.12, 0.12, 'woodDark', 0, 1.8, 0, {parent: g}); add(new THREE.TorusGeometry(0.2, 0.05, 6, 12), 'dark', 0, 2.15, 0, {parent: g}); }
  for (let i = 0; i < 26; i++) { const x = -2 + hash3(i, 1, 8) * 17, z = -0.8 - hash3(i, 2, 8) * 18; add(blob(0.28 + 0.25 * hash3(i, 3, 8), i, 0.2, 1.5, 1.2, 0.6, 1, 0), i % 3 ? 'stone' : 'rock', x, 0.08, z, {parent: stG}); }

  // ── дом на дне
  { const g = grp(hoG); g.position.set(4.6, 0, -9.5); g.rotation.y = -0.25; g.scale.setScalar(0.95); house(K, 0, -3.2, 2.8, {parent: g}); const s = grp(hoG); s.position.set(6.9, 0, -4.6); box(0.12, 2.4, 0.12, 'wood', -0.8, 1.2, 0, {parent: s}); box(0.12, 2.4, 0.12, 'wood', 0.8, 1.2, 0, {parent: s}); box(2.1, 1.0, 0.1, 'sale', 0, 1.95, 0.05, {parent: s}); for (let i = 0; i < 9; i++) { box(0.1, 0.9, 0.1, 'white', 0.4 + i * 0.75, 0.45, -3.2, {parent: hoG}); box(0.75, 0.08, 0.06, 'white', 0.78 + i * 0.75, 0.62, -3.14, {parent: hoG}); } const t = tree(-0.2, 0, -12.5, 1.9, 0.95, 77); hoG.add(t.g); }

  // ── вода снизу, бассейны, дождь
  const ND = 150, drop = inst(new THREE.SphereGeometry(0.23, 8, 6).scale(1, 1.35, 1), new THREE.MeshBasicMaterial({color: '#3fa9e8'}), ND, false); drop.userData.noLine = true;
  const poolT = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#f7f4ea'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#39b3e6'; g.fillRect(12, 12, 232, 104); g.fillStyle = '#dff6ff'; for (let i = 1; i < 6; i++) g.fillRect(12, 12 + i * 17.3 - 2, 232, 4); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const pool = inst(new THREE.PlaneGeometry(1.9, 0.95), new THREE.MeshBasicMaterial({map: poolT}), 40, false);
  const NR = 700, rr = rnd(5), RP = Array.from({length: NR}, () => [(rr() - 0.5) * 60, -0.6 - rr() * 45, rr()]);
  const rain = inst(new THREE.BoxGeometry(0.035, 1.4, 0.035), new THREE.MeshBasicMaterial({color: '#dceaf2', transparent: true, opacity: 0.55, depthWrite: false}), NR, false); rain.receiveShadow = false; rain.userData.noLine = true;

  let sk = '';
  function animate(q) {
    const t = q.t ?? 0, old = (q.old ?? 0) > 0.5 ? 1 : 0, er = q.er ?? 0, ap = (q.ap ?? 1) > 0.5 && !old, st = (q.st ?? 0) > 0.5, ho = (q.ho ?? 0) > 0.5, lvl = q.lvl ?? -1.25, wa = q.wa ?? 0, pu = q.pu ?? 1, gw = q.gw ?? -8.2, wet = q.wet ?? 0;
    U.uT.value = t; U.uG.value = gw; U.uWa.value = wa; U.uAp.value = ap ? 1 : 0; U.uOld.value = old; U.uLv.value = lvl; U.uSt.value = st ? 1 : 0;
    newG.visible = !old; oldG.visible = !!old; apG.visible = ap; stG.visible = st; hoG.visible = ho; puG.visible = !st;
    landUpd(old, er, q.mud ?? 0, wet);
    const k0 = `${old}_${er.toFixed(4)}`; if (k0 !== sk) { sk = k0; setStrip(soilG, FX, () => -26, (x) => S(x, 0, old, er)); }
    setStrip(wfG, FW, (x) => S(x, 0, old, er), (x) => (old || x > -6 ? lvl + wa * wave(x, -0.12, t) : -99)); wface.visible = true;
    topN.visible = !old; topO.visible = !!old; topN.position.y = topO.position.y = lvl;
    // насос
    imp.rotation.z = -(q.im ?? t * 6); const wl = Math.max(-1.35, Math.min(0.5, lvl)); well.scale.y = wl + 3.4; well.position.set(-0.9, (wl - 3.4) / 2, -0.1);
    for (let i = 0; i < NBd; i++) { const u = ((i / NBd + (q.bd ?? t * 0.16)) % 1 + 1) % 1, a = pc.getPointAt(Math.min(0.999, u)); put(bead, i, a.x, a.y, a.z + 0.3, Math.max(1e-3, pu * sm(u / 0.04) * sm((1 - u) / 0.04))); } bead.instanceMatrix.needsUpdate = true;
    spout.scale.setScalar(Math.max(0.001, pu)); spout.visible = pu > 0.02; lev.rotation.z = lerp(-2.5, -0.5, pu); lampM.color.set('#e8402f').lerp(tc.set('#4fdf5a'), pu);
    // лодки
    yachts.forEach((Y) => { const z = -2 - ((((-Y.z - 2 + t * 0.55) % 92) + 92) % 92); Y.m.position.set(-11.1, 2.42 + 0.05 * Math.sin(t * 1.4 + Y.i * 2), z); Y.m.rotation.set(0.05 * Math.sin(t * 1.1 + Y.i), Math.PI / 2, 0); Y.m.scale.setScalar(Math.max(0.01, 1.2 * sm((-z - 2) / 2) * sm((z + 94) / 8))); });
    const lb = ap || ho ? sm((lvl - 1.9) / 0.4) : 0; lakeB.forEach((Y) => { Y.m.visible = lb > 0.01; Y.m.scale.setScalar(Math.max(0.01, 0.85 * lb)); Y.m.position.set(Y.x + 0.25 * Math.sin(t * 0.3 + Y.i), lvl - 0.12 + 0.05 * Math.sin(t * 1.3 + Y.i), Y.z); Y.m.rotation.set(0.05 * Math.sin(t + Y.i), Y.r, 0); });
    mills.forEach((r, i) => { r.rotation.z = -t * 0.7 - i; });
    // самолёты
    plane.visible = (q.pl ?? 1) > 0.5; const lp = q.lp ?? -1; landP.visible = lp >= 0; if (lp >= 0) { const d = lerp(-118, -8, lp), hh = lp < 0.62 ? 13 * Math.pow(1 - lp / 0.62, 1.35) : 0; landP.position.set(4.2, PY + hh, d); landP.rotation.set(hh > 0 ? 0.07 * sm(hh / 1.5) : 0, Math.PI, 0); }
    const tw = cl((lvl - 0.25) / 0.5) * 3.0; tun.visible = tw > 0.01; tun.scale.y = Math.max(0.01, tw); tun.position.set(6.1, -6.42 + tw / 2, -0.15);
    fl.forEach((F) => { F.g.visible = plane.visible; const y = Math.max(F.x < -1.6 ? 0 : 0.19, lvl - 0.22), on = cl((lvl - 0.45) / 0.3); F.g.position.set(F.x + on * (0.5 * Math.sin(t * 0.35 + F.i)), y + on * 0.06 * Math.sin(t * 1.7 + F.i), F.z); F.g.rotation.set(on * 0.25 * Math.sin(t * 0.9 + F.i), F.i + on * 0.3 * Math.sin(t * 0.3), on * (0.35 + 0.15 * Math.sin(t * 1.2 + F.i))); });
    // берег и корабли
    vil.forEach((V) => { const e = edge(er, V.z), k = sm((V.x + 1.1 - e) / 2.6), x = V.x + k * 1.2; V.g.position.set(x, 3.15 - k * 5.4, V.z); V.g.rotation.set(0, 0.5 + V.i * 0.2, -k * 0.75); V.g.visible = k < 0.99; });
    const sh = q.sh ?? 0; SP.forEach((L, k) => { const im = ships[k]; im.visible = !!old && sh > 0.01; if (!im.visible) return; L.forEach(([x, z, r], i) => { const X = x + (k ? -1 : 1) * 0.35 * (((q.st0 ?? 0) + t) % 60 - 30) * 0.25; const y = lvl - 0.35 + wa * wave(X, z, t) * 0.8 + 0.06 * Math.sin(t * 1.3 + i); put(im, i, X, y, z, Math.max(0.01, 0.92 * sh), 0.06 * Math.sin(t * 1.1 + i), r, 0.03 * Math.sin(t * 0.9 + i * 2)); }); im.instanceMatrix.needsUpdate = true; });
    const fi = q.fi ?? 0; puff.visible = flash.visible = !!old && fi > 0.01; if (puff.visible) { for (let i = 0; i < NP / 3; i++) { const k = i % 2, L = SP[k], Q = L[(i >> 1) % 6], u = ((t * 0.42 + hash3(i, 4, 1)) % 1 + 1) % 1, X = Q[0] + (k ? -1 : 1) * 0.35 * (((q.st0 ?? 0) + t) % 60 - 30) * 0.25, ox = X + (hash3(i, 6, 1) - 0.5) * 3, oz = Q[1] + 1.2; put(flash, i, ox, lvl + 0.9, oz + 0.3, u < 0.09 ? fi * (1 - u / 0.09) * 1.6 : 1e-4);
      for (let j = 0; j < 3; j++) { const s = u < 0.02 ? 1e-4 : (0.3 + 0.95 * u + 0.15 * j) * sm(u / 0.12) * sm((1 - u) / 0.45) * fi; put(puff, i * 3 + j, ox + (j - 1) * 0.7 * (0.4 + u), lvl + 0.95 + u * 1.9 + 0.2 * j, oz + 0.5 + u * 1.4, Math.max(1e-4, s), u + j, i, 0); } } puff.instanceMatrix.needsUpdate = flash.instanceMatrix.needsUpdate = true; }
    // паровые машины
    if (st) { beams.forEach(({b, rod}, i) => { const a = 0.17 * Math.sin(t * 2.1 + (i % 2) * Math.PI); b.rotation.x = a; const y = 3.7 - Math.sin(a) * 3.2; rod.scale.y = Math.max(0.1, y - 0.4); rod.position.y = (y + 0.4) / 2; }); } spouts.forEach((f) => f(t + 20, st ? 1 : 0));
    // тюльпаны поникают под водой, капли, бассейны, дождь
    const se = q.se ?? 0; drop.visible = se > 0.01; if (drop.visible) { for (let i = 0; i < ND; i++) { const u = ((t * 0.17 + hash3(i, 1, 1)) % 1 + 1) % 1, x = -6 + hash3(i, 2, 1) * 21, top = Math.max(S(x, 0, 0, 0), -9) - 0.2, y = lerp(-15, top, u); const inT = ap && x > 2.7 && x < 9.5 && y > -6.8 && y < -3.1 || x > -2.2 && x < 0.4 && y > -3.8; put(drop, i, x + 0.25 * Math.sin(u * 14 + i), y, 0.22, inT ? 1e-4 : se * sm(u / 0.08) * sm((1 - u) / 0.06) * (0.75 + 0.5 * hash3(i, 3, 1))); } drop.instanceMatrix.needsUpdate = true; }
    const po = q.po ?? 0; pool.visible = po > 0.002; if (pool.visible) { for (let i = 0; i < 40; i++) { const k = sm((po * 46 - i) / 5); put(pool, i, -6.1 + (i % 8) * 2.1, -8.2 - Math.floor(i / 8) * 1.15, 0.45, Math.max(1e-4, k)); } pool.instanceMatrix.needsUpdate = true; }
    const ra = q.rain ?? 0; rain.visible = ra > 0.01; if (rain.visible) { RP.forEach(([x, z, o], i) => { const u = ((t * 0.95 + o) % 1 + 1) % 1, g0 = Math.max(0, lvl); put(rain, i, x - u * 1.5, g0 + 28 * (1 - u) + 0.7, z, hash3(i, 7, 7) < ra ? 1 : 1e-4, 0, 0, -0.05); }); rain.instanceMatrix.needsUpdate = true; }
  }
  return {animate, wins: K.wins, lamps: K.lamps};
}
