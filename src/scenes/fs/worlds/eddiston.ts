// @ts-nocheck
// Мир «Маяк Эддистон» (27.12, «ШТА?!», Ф0 «собери сам»). 1 ед. = 2 м. Скала посреди моря, постоянный срез воды z=0, дно с обломками.
// Четыре маяка на одной скале: A — деревянный нарядный (Уинстенли), B — гладкий дубовый конус (Радьерд), C — каменный с «ласточкиным хвостом» (Смитон), D — новый рядом.
// q: t, A (высота зыби), lvl (прилив), wx/wh (волна-вал: где гребень, высота), sp/sh (брызги: ход 0..1, высота), up (вода взбегает по башне 0..1),
//    a (сборка A), aw (A разбит, обломки на дно), b (сборка B), fire, bf (B рассыпался), c (сколько рядов камня), pull (камень вырван), dv (ряд «пазл»), tug (камень дёргают),
//    ml (раствор размывает), mx (известь + глина), hd (раствор окаменел), oak (дуб), sw (качка), und (подмыв), tp (верх увозят), ch (цепь тянет низ), d (новый маяк)
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeKit, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 1;
const cl = (v) => Math.min(1, Math.max(0, v));
const ZT = -4, YB = 0.9, BED = -9.6, HC = 0.45, NC = 18;
const prof = (h) => 1.32 + 1.12 * Math.exp(-h / 1.7);
const hump = (d, H) => H * (d > 0 ? Math.exp(-(d * d) / 2.6) : Math.exp(-(d * d) / 16));
const WAVE = (q, x, z, t) => {
  const A = q.A ?? 0.3; const far = cl(1 - (-z - 40) / 160);
  let y = A * (0.62 * Math.sin(0.42 * x - 1.3 * t) + 0.38 * Math.sin(0.19 * x + 0.13 * z - 0.9 * t + 1.3)) * far + (q.lvl ?? 0);
  if ((q.wh ?? 0) > 0.01) y += hump(x - (q.wx ?? -30) + 0.05 * z, q.wh) * cl(1 - (-z - 14) / 30);
  return y;
};
const FB = Math.PI / 2 - 0.42; // угол «подопытного» камня: к зрителю, чуть вправо
export const T = {
  lampA: [0.7, 9.0, ZT], cone: [1.3, 5.2, ZT + 0.8], candles: [0.5, 8.9, ZT + 0.5], lime: [-1.75, 5.6, ZT + 1.6], clay: [1.75, 5.6, ZT + 1.6],
  block: [Math.cos(FB) * 2.3, YB + 0.75, ZT + Math.sin(FB) * 2.3], base: [2.3, 1.5, ZT + 0.5], notch: [-3.2, -2.1, -0.6], stump: [1.7, 2.4, ZT + 0.8], tower: [1.2, 6.5, ZT + 0.6],
  newT: [9.6, 13, -7], mortar: [1.5, YB + 0.95, ZT + 1.6], bed: [6, BED + 0.6, -2],
};
export const CAMS = {
  hookE: {pos: [4.2, 6.6, 15.6], look: [0, 3.2, -4], fov: 50},
  m0: {pos: [3, 5, 21], look: [0, 2.9, -4], fov: 50},
  m1: {pos: [-2.5, 4.4, 20], look: [0.6, 2.7, -4], fov: 50},
  wreck: {pos: [2.5, 2.2, 21], look: [1.8, 0.2, -4], fov: 50},
  b0: {pos: [-3, 3.4, 17.5], look: [0, 2.4, -4], fov: 50},
  b1: {pos: [4, 4.6, 18], look: [0, 3.5, -4], fov: 50},
  can: {pos: [3.4, 8.6, 5.5], look: [0, 7.9, -4], fov: 48},
  burn: {pos: [-3.6, 3.2, 20], look: [0, 2.6, -4], fov: 50},
  st0: {pos: [3.6, 8.2, 6.6], look: [0.2, 1.0, -3.4], fov: 46},
  st1: {pos: [2.6, 9.4, 4.4], look: [0.2, 1.1, -3.6], fov: 46},
  st2: {pos: [3.8, 5.8, 5.6], look: [0.5, 1.2, -3.2], fov: 46},
  tide: {pos: [-2.4, 5.8, 10.5], look: [0, 1.3, -4], fov: 48},
  mix: {pos: [0.6, 5.6, 10.5], look: [0, 2.5, -4], fov: 48},
  oak0: {pos: [-4, 4.4, 20], look: [0, 2.6, -4], fov: 50},
  oak1: {pos: [2, 3.4, 19], look: [-0.4, 2.4, -4], fov: 50},
  age: {pos: [6.5, 5.6, 20], look: [0, 3.5, -4], fov: 50},
  rock0: {pos: [-3, 1.6, 17], look: [-0.4, 0.4, -4], fov: 50},
  rock1: {pos: [-5, -0.8, 13], look: [-1.9, -1.0, -3], fov: 50},
  off: {pos: [4.5, 4.6, 26], look: [4.6, 2.6, -4], fov: 54},
  stump: {pos: [2.2, 5.6, 9.5], look: [0.1, 1.6, -4], fov: 48},
  new0: {pos: [5.5, 5.4, 27], look: [4.6, 3.4, -5.5], fov: 54},
  new1: {pos: [9, 7.5, 31], look: [5.4, 6.4, -6], fov: 54},
  cover: {pos: [-2, 5, 27], look: [0, 6.4, -4], fov: 50},
};
export const ORBITS = {hook: {c: [0, 3.2, ZT], r: [23.5, 20.3], h: [7, 3.4], a: [-62, 12], fov: [54, 50]}};

// ── контур камня в кольце: боковые стыки прямые или «ласточкин хвост», внутренняя дуга с шипом
const radial = (a, r1, r2, dov) => { // точки от r1 к r2 вдоль угла a; шип в сторону +угла
  const rm = (r1 + r2) / 2, L = r2 - r1, w = 0.2 * L, o = dov ? 0.3 : 0; const P = [[r1, 0], [rm - w * 0.6, 0], [rm - w * 1.15, o], [rm + w * 1.15, o], [rm + w * 0.6, 0], [r2, 0]];
  return P.map(([r, d]) => { const ux = Math.cos(a), uy = Math.sin(a); return [ux * r - uy * d, uy * r + ux * d]; });
};
const blockShape = (a0, a1, r1, r2, dov) => {
  const A = radial(a0, r1, r2, dov), B = radial(a1, r1, r2, dov), P = [...A]; const g = 0.004;
  for (let i = 1; i < 5; i++) { const a = lerp(a0, a1, i / 5); P.push([Math.cos(a) * r2, Math.sin(a) * r2]); }
  for (let i = 5; i >= 0; i--) P.push(B[i]);
  if (dov) { const am = (a0 + a1) / 2, h = 0.16 * (a1 - a0), h2 = 0.26 * (a1 - a0), ri = r1 - 0.3; for (const [a, r] of [[am + h, r1], [am + h2, ri], [am - h2, ri], [am - h, r1]]) P.push([Math.cos(a) * r, Math.sin(a) * r]); }
  else for (let i = 4; i > 0; i--) { const a = lerp(a0, a1, i / 5); P.push([Math.cos(a) * r1, Math.sin(a) * r1]); }
  return new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(x * (1 - g), y * (1 - g))));
};
// сердцевина с гнёздами под шипы
const coreShape = (n, off, r1, dov) => { const P = [], st = Math.PI * 2 / n; for (let i = 0; i < n; i++) { const a0 = off + i * st, am = a0 + st / 2, h = 0.16 * st, h2 = 0.26 * st, ri = r1 - 0.3; P.push([a0, r1]); if (dov) P.push([am - h, r1], [am - h2, ri], [am + h2, ri], [am + h, r1]); else P.push([am, r1]); } return new THREE.Shape(P.map(([a, r]) => new THREE.Vector2(Math.cos(a) * r * 0.99, Math.sin(a) * r * 0.99))); };
const solid = (shape, h, taper) => { const g = new THREE.ExtrudeGeometry(shape, {depth: h, bevelEnabled: false, curveSegments: 1}); g.rotateX(-Math.PI / 2); g.scale(1, 1, -1); // y вверх, z = +угол
  { const ix = g.index; if (ix) { const a = ix.array; for (let i = 0; i < a.length; i += 3) { const s = a[i]; a[i] = a[i + 1]; a[i + 1] = s; } } else { const p = g.attributes.position; for (let i = 0; i < p.count; i += 3) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)); p.setXYZ(i + 1, x, y, z); } } }
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = lerp(1, taper, p.getY(i) / h); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.deleteAttribute('uv'); g.computeVertexNormals(); return g; };
const GR = ['#d9cfbf', '#c9beae', '#e3dacb', '#bfb4a6', '#d2c3b0'], GD = ['#e6dac4', '#bba996'];
const tint = (g, hex, k = 1) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[3 * i] = c.r * k; a[3 * i + 1] = c.g * k; a[3 * i + 2] = c.b * k; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };

export function build(scene, sky) {
  const K = makeKit(scene, {oakW: '#b27a48', oakW2: '#9a6638', timber: '#c99a62', timberD: '#8a5c38', paintW: '#f3ead8', teal: '#3f8a92', redR: '#c4533c', iron: '#4a4f58', limeW: '#f7f4ea', clayO: '#d2743e', mort: '#e9e4d6',
    bed: '#c9b184', bedD: '#8d7a62', bedR: '#6d6478', kelp: '#4f8f5a', kelp2: '#7fae4a', granN: '#cbbfae', granN2: '#b9ad9d', arr: '#ffd54a', hull: '#6a4530', hullW: '#efe5cf', sail: '#f6ecd6', bark: '#7d5a42', foam: '#f4fafc', coast: '#8fa98a'});
  const {add, box, cyl, cloud, blob, M} = K, DS = {side: THREE.DoubleSide};
  scene.fog.near = 90; scene.fog.far = 420;
  // ── вода: тёмная даль, срез, поверхность (приём «Шлюпки»)
  { const g = new THREE.PlaneGeometry(800, 300, 4, 120); g.translate(0, -150, 0); const p = g.attributes.position, c = [], a = new THREE.Color('#3f97b6'), b = new THREE.Color('#14486a'); for (let i = 0; i < p.count; i++) { const col = a.clone().lerp(b, Math.pow(cl(-p.getY(i) / 16), 0.8)); c.push(col.r, col.g, col.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, depthWrite: false})); m.position.set(0, -0.6, -40); scene.add(m); const fl = new THREE.Mesh(new THREE.PlaneGeometry(900, 420), new THREE.MeshBasicMaterial({color: '#2b6d92', transparent: true, depthWrite: false})); fl.rotation.x = -Math.PI / 2; fl.position.set(0, -1.6, -249); fl.userData.noLine = m.userData.noLine = true; scene.add(fl); }
  const NXS = 640, XS0 = -80, XS1 = 80, sliceG = new THREE.BufferGeometry();
  { const P = [], I = [], c = [], a = new THREE.Color('#58b4d0'), b = new THREE.Color('#1c6288'); for (let i = 0; i <= NXS; i++) { const x = XS0 + (XS1 - XS0) * i / NXS; P.push(x, 0, 0.06, x, BED, 0.06); c.push(a.r, a.g, a.b, b.r, b.g, b.b); }
    for (let i = 0; i < NXS; i++) { const k = 2 * i; I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } sliceG.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); sliceG.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); sliceG.setIndex(I); }
  const slice = new THREE.Mesh(sliceG, new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: 0.17, depthWrite: false, side: THREE.DoubleSide})); slice.renderOrder = 5; slice.userData.noLine = true; slice.frustumCulled = false; scene.add(slice);
  const edgeG = new THREE.BufferGeometry(); { const I = []; for (let i = 0; i < NXS; i++) { const k = 2 * i; I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } edgeG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((NXS + 1) * 6), 3)); edgeG.setIndex(I); }
  const edge = new THREE.Mesh(edgeG, new THREE.MeshBasicMaterial({color: '#e6f6fc', transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide})); edge.renderOrder = 6; edge.frustumCulled = false; edge.userData.noLine = true; scene.add(edge);
  const surfG = new THREE.PlaneGeometry(520, 380, 260, 90); surfG.rotateX(-Math.PI / 2); surfG.translate(0, 0, -190);
  { const p = surfG.attributes.position; for (let i = 0; i < p.count; i++) { const u = -p.getZ(i) / 380; p.setZ(i, -380 * Math.pow(u, 1.8)); const x = p.getX(i) / 260; p.setX(i, 260 * Math.sign(x) * Math.pow(Math.abs(x), 1.6)); } }
  const sCol = new Float32Array(surfG.attributes.position.count * 3).fill(1); surfG.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
  const surf = new THREE.Mesh(surfG, new THREE.MeshStandardMaterial({vertexColors: true, transparent: true, opacity: 0.9, roughness: 0.4, metalness: 0.05, depthWrite: false, side: THREE.DoubleSide, flatShading: true})); surf.renderOrder = 3; surf.userData.noLine = true; surf.frustumCulled = false; scene.add(surf);
  const cSea = new THREE.Color('#4a9abd'), cFo = new THREE.Color('#eef8fb'), cT = new THREE.Color();
  // ── дно: песок, слои, валуны, водоросли
  const bedY = (x) => BED + 0.35 * Math.sin(x * 0.35) + 0.2 * Math.sin(x * 0.9 + 1);
  { const layers = [['bed', 0, 1.0], ['bedD', 1.0, 2.6], ['bedR', 2.6, 14]]; for (const [role, d0, d1] of layers) { const P = [], I = []; const n = 160; for (let i = 0; i <= n; i++) { const x = -80 + i, w = 0.25 * Math.sin(x * 0.5 + d0); P.push(x, bedY(x) - d0 + (d0 ? w : 0), 0, x, bedY(x) - d1 + (d1 < 9 ? 0.25 * Math.sin(x * 0.5 + d1) : 0), 0); } for (let i = 0; i < n; i++) { const k = 2 * i; I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); add(g, role, 0, 0, 0, {cast: false, mat: DS}); }
    const g = new THREE.PlaneGeometry(160, 40, 160, 14); g.rotateX(-Math.PI / 2); g.translate(0, 0, -20); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); p.setY(i, bedY(p.getX(i)) + (z < -0.5 ? 0.35 * (hash3(i, 3, 1) - 0.5) - 0.02 * z * 0.4 : 0)); } g.computeVertexNormals(); add(g, 'bed', 0, 0, 0, {cast: false}); }
  const kel = [], r0 = rnd(11);
  for (let i = 0; i < 26; i++) { const x = -19 + i * 1.75 + r0(); const z = -0.6 - 3.5 * r0(); if (Math.abs(x) < 6.6 || Math.abs(x - 9.5) < 2.4 && z > -3) { if (i % 3) continue; } add(blob(0.35 + 0.5 * r0(), 200 + i, 0.25, 1.4, 1.3, 0.8, 1), i % 2 ? 'rock' : 'bedR', x, bedY(x) + 0.15, z - 0.6); const g = new THREE.Group(); g.position.set(x + 0.7, bedY(x + 0.7), z); scene.add(g); for (let j = 0; j < 3; j++) { const h = 1.3 + 1.8 * r0(); const s = new THREE.Shape(); s.moveTo(-0.09, 0); s.quadraticCurveTo(0.25, h * 0.4, -0.05, h); s.quadraticCurveTo(0.05, h * 0.4, 0.12, 0); add(new THREE.ShapeGeometry(s, 5), j % 2 ? 'kelp' : 'kelp2', (j - 1) * 0.28, 0, j * 0.12, {parent: g, mat: DS, cast: false}); } kel.push(g); }
  // ── скала: слоистая, спереди срезана плоскостью z = −0.12; und — подмыв (вырез под самой башней)
  const NA = 56, ROWS = [[YB, 0], [YB, 1.2], [YB, 2.3], [YB - 0.05, 3.1], [0.55, 3.5], [0.1, 3.8], [-0.4, 4.1], [-0.9, 4.25], [-1.4, 4.4], [-1.9, 4.5], [-2.4, 4.6], [-2.9, 4.75], [-3.4, 4.95], [-4.0, 5.2], [-5.0, 5.6], [-6.2, 6.1], [-7.6, 6.8], [-9.0, 7.6], [-10.5, 8.6]];
  const makeRock = (cx, cz, k, seed, dy = 0) => { const g = new THREE.BufferGeometry(), n = NA + 1, P = new Float32Array(ROWS.length * n * 3), C = new Float32Array(ROWS.length * n * 3), I = []; for (let j = 0; j < ROWS.length - 1; j++) for (let i = 0; i < NA; i++) { const a = j * n + i, b = a + n; I.push(a, a + 1, b, b, a + 1, b + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(I); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide})); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
    const cs = ['#a5806f', '#7c6273', '#b8957a', '#66566e', '#94735f'].map((h) => new THREE.Color(h)), wet = new THREE.Color('#4f5a4a'), deepC = new THREE.Color('#1f6484');
    const set = (u) => { ROWS.forEach(([y, r], j) => { for (let i = 0; i <= NA; i++) { const a = (i % NA) / NA * Math.PI * 2, nx = Math.cos(a), nz = Math.sin(a); let R = r * k * (1 + (j > 3 ? 0.26 : 0.1) * (vnoise(nx * 2.1 + seed, y * 0.55, nz * 2.1) - 0.45)); const o = 3 * (j * n + i);
        if (u > 0) { const w = Math.exp(-(((y + 2.0) / 1.25) ** 2)) * (0.55 + 0.45 * sm(cl(0.5 - nx * 0.6))); R *= 1 - 0.62 * u * w; }
        let z = cz + nz * R; z = Math.min(z, -0.12); P[o] = cx + nx * R; P[o + 1] = y + dy + (j > 2 ? 0.16 * (hash3(i % NA, j, seed) - 0.5) : 0); P[o + 2] = z;
        const c = cs[j % 5]; cT.copy(c); if (y > -1 && y < 0.5) cT.lerp(wet, 0.55); if (hash3(i % NA, j, 5) > 0.72) cT.multiplyScalar(1.16); if (hash3(i % NA, j, 7) > 0.86) cT.multiplyScalar(0.7); if (y < -0.3) cT.lerp(deepC, Math.min(0.5, 0.16 + 0.045 * -y)); C[o] = cT.r; C[o + 1] = cT.g; C[o + 2] = cT.b; } }); g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; g.computeVertexNormals(); };
    set(0); return set; };
  const rockSet = makeRock(0, ZT, 1, 3); makeRock(9.6, -7.5, 0.86, 21, -0.35);
  for (const [x, z, s] of [[-7.6, -6, 0.9], [-9.4, -9, 1.3], [16, -14, 1.6], [4.6, -9, 0.8]]) add(blob(s, x * 3 + 90, 0.3, 1.3, 1.5, 0.7, 1.1), 'bedR', x, 0.0, z);
  // подмыв: отколотые куски
  const chunks = []; for (let i = 0; i < 9; i++) chunks.push({m: add(blob(0.42 + 0.42 * hash3(i, 2, 8), 300 + i, 0.3, 1.4), i % 2 ? 'rock' : 'bedR', 0, 0, 0), x: -3.9 + 0.75 * i + 0.3 * hash3(i, 1, 1), z: -0.7 - 0.8 * hash3(i, 5, 2)});
  // жизнь на срезе скалы: водоросли и мидии (в зоне подмыва прячутся)
  const life = [], rl = rnd(23); for (const cx of [0, 9.6]) for (let i = 0; i < 15; i++) { const y = -1.0 - 0.55 * i - 0.4 * rl(), hw = lerp(3.4, 6.6, cl(-y / 9)) * (cx ? 0.8 : 1), x = cx + (rl() * 2 - 1) * hw * 0.8, z = cx ? -1.4 : -0.05; if (cx && y > -4) continue; const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g); if (i % 3) { for (let j = 0; j < 3; j++) { const h = 0.6 + 0.7 * rl(), s = new THREE.Shape(); s.moveTo(-0.07, 0); s.quadraticCurveTo(0.2, h * 0.4, -0.04, h); s.quadraticCurveTo(0.05, h * 0.4, 0.1, 0); add(new THREE.ShapeGeometry(s, 4), j % 2 ? 'kelp' : 'kelp2', (j - 1) * 0.2, 0, 0.01 * j + 0.05, {parent: g, mat: DS, cast: false}); } kel.push(g); } else for (let j = 0; j < 5; j++) add(blob(0.13, 900 + i * 5 + j, 0.2, 1.4, 1.5, 0.8, 0.8, 0), j % 2 ? 'glassDark' : 'hillFar', (j - 2) * 0.24, 0.12 * Math.sin(j * 2), 0, {parent: g, cast: false}); life.push({g, y, own: !cx}); }
  // ── берег и парусник вдали
  for (const [x, s, k] of [[-120, 26, 1], [-85, 20, 2], [-52, 14, 3], [-150, 30, 4], [-190, 26, 5]]) add(blob(s, k * 9, 0.2, 1.3, 2.0, 0.42, 1), 'coast', x, -1, -250, {cast: false, recv: false});
  const far = new THREE.Group(); scene.add(far); { cyl(0.1, 0.12, 5, 'hull', 0, 3, 0, {parent: far}); const h = new THREE.Shape(); h.moveTo(-3, 1); h.lineTo(3.4, 1.2); h.lineTo(2.4, -0.3); h.lineTo(-2.4, -0.3); h.closePath(); add(new THREE.ExtrudeGeometry(h, {depth: 1.4, bevelEnabled: false}), 'hull', 0, 0, -0.7, {parent: far}); for (const [x, y, w, hh] of [[-0.1, 3.9, 2.6, 1.8], [-0.1, 2.1, 3.2, 1.6]]) box(w, hh, 0.12, 'sail', x, y, 0.2, {parent: far, r: 0.05}); far.scale.setScalar(1.5); }
  const clouds = [cloud(sky, -70, 52, -170, 8, 41), cloud(sky, 26, 64, -190, 10, 42), cloud(sky, 84, 46, -180, 7, 43), cloud(sky, -14, 36, -210, 6, 44)];

  const R = new THREE.Group(); R.position.set(0, YB, ZT); scene.add(R); // всё, что стоит на скале
  const glass = {emissive: 1, win: 1, ei: 1.1};
  // ── A: деревянный нарядный
  const Apr = []; const aGr = new THREE.Group(); R.add(aGr); const rA = rnd(77);
  const apart = (y, f) => { const g = new THREE.Group(); g.position.y = y; aGr.add(g); f(g); Apr.push({g, y, x1: 3.9 + 5.2 * rA(), y1: 0.35 + 0.5 * rA(), z1: 1.2 + 2.0 * rA(), rx: 1.2 + 2 * rA(), rz: 1.2 + 1.5 * rA(), up: 1.5 + 2.5 * rA()}); };
  const rail = (g, r, n, y) => { cyl(r, r, 0.14, 'timberD', 0, y, 0, {parent: g, seg: 8}); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; cyl(0.045, 0.045, 0.5, 'paintW', Math.cos(a) * (r - 0.1), y + 0.3, Math.sin(a) * (r - 0.1), {parent: g, seg: 5}); } add(new THREE.TorusGeometry(r - 0.1, 0.05, 5, 8).rotateX(Math.PI / 2), 'paintW', 0, y + 0.56, 0, {parent: g}); };
  apart(0, (g) => { cyl(1.75, 1.95, 1.3, 'stone', 0, 0.65, 0, {parent: g, seg: 8}); box(0.7, 1.0, 0.2, 'door', 0.35, 0.6, 1.66, {parent: g}); });
  const planks = (g, r0, r1, h, y, n) => { for (let i = 0; i < n; i++) add(new THREE.CylinderGeometry(r1, r0, h, 1, 1, false, i / n * Math.PI * 2, Math.PI * 2 / n), i % 2 ? 'timber' : 'oakW', 0, y, 0, {parent: g, mat: DS}); };
  apart(1.32, (g) => { planks(g, 1.6, 1.5, 1.5, 0.75, 16); for (const a of [0.25, 1.25, -0.8]) { const m = box(0.5, 0.62, 0.14, 'glass', Math.sin(a) * 1.5, 0.8, Math.cos(a) * 1.5, {parent: g, mat: glass}); m.rotation.y = a; const s = box(0.62, 0.1, 0.2, 'teal', Math.sin(a) * 1.52, 1.2, Math.cos(a) * 1.52, {parent: g}); s.rotation.y = a; } });
  apart(2.84, (g) => rail(g, 1.95, 12, 0.08));
  apart(3.0, (g) => { planks(g, 1.3, 1.2, 1.35, 0.68, 14); for (const a of [0.5, -0.45]) { const m = box(0.45, 0.6, 0.14, 'glass', Math.sin(a) * 1.22, 0.72, Math.cos(a) * 1.22, {parent: g, mat: glass}); m.rotation.y = a; } });
  apart(4.37, (g) => { cyl(1.45, 1.6, 0.35, 'redR', 0, 0.18, 0, {parent: g, seg: 8}); rail(g, 1.5, 10, 0.4); });
  apart(4.95, (g) => { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; cyl(0.09, 0.09, 1.1, 'paintW', Math.cos(a) * 0.95, 0.55, Math.sin(a) * 0.95, {parent: g, seg: 6}); } cyl(0.6, 0.6, 1.1, 'timber', 0, 0.55, 0, {parent: g, seg: 8}); });
  apart(6.06, (g) => { cyl(1.25, 1.25, 0.14, 'timberD', 0, 0.07, 0, {parent: g, seg: 8}); cyl(0.78, 0.78, 1.05, 'glass', 0, 0.66, 0, {parent: g, seg: 8, mat: glass}); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; cyl(0.05, 0.05, 1.05, 'iron', Math.cos(a) * 0.8, 0.66, Math.sin(a) * 0.8, {parent: g, seg: 5}); } });
  apart(7.25, (g) => { add(new THREE.ConeGeometry(1.15, 0.95, 8), 'redR', 0, 0.48, 0, {parent: g}); cyl(0.05, 0.05, 1.5, 'iron', 0, 1.5, 0, {parent: g, seg: 5}); box(0.7, 0.3, 0.05, 'glassDark', 0.36, 2.0, 0, {parent: g, material: M('teal')}); });
  apart(3.0, (g) => { const m = box(2.6, 0.12, 0.12, 'timberD', 2.2, 0.3, 0.2, {parent: g}); m.rotation.z = 0.3; cyl(0.03, 0.03, 1.2, 'rope', 3.3, -0.0, 0.2, {parent: g, seg: 4}); });
  // ── B: гладкий конус из дубовых брусьев
  const bGr = new THREE.Group(); R.add(bGr); const NB = 22, HB = 7.0, stv = [], oakM = [new THREE.MeshStandardMaterial({color: '#b27a48', flatShading: true, roughness: 1, side: THREE.DoubleSide}), new THREE.MeshStandardMaterial({color: '#97633a', flatShading: true, roughness: 1, side: THREE.DoubleSide})], oakC = oakM.map((m) => m.color.clone()), coal = new THREE.Color('#2b2422');
  for (let i = 0; i < NB; i++) { const g = new THREE.CylinderGeometry(1.12, 1.95, HB, 1, 5, false, i / NB * Math.PI * 2, Math.PI * 2 / NB); g.translate(0, HB / 2, 0); const m = new THREE.Mesh(g, oakM[i % 2]); m.castShadow = m.receiveShadow = true; bGr.add(m); const a = (i + 0.5) / NB * Math.PI * 2; stv.push({m, a, i}); }
  const bBands = [1.2, 3.4, 5.6].map((y) => { const r = lerp(1.95, 1.12, y / HB) + 0.05; return cyl(r - 0.02, r + 0.02, 0.2, 'iron', 0, y, 0, {parent: bGr, seg: 22}); });
  const bTop = new THREE.Group(); bTop.position.y = HB; bGr.add(bTop); cyl(1.5, 1.5, 0.14, 'timberD', 0, 0.09, 0, {parent: bTop, seg: 12}); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; cyl(0.04, 0.04, 0.5, 'iron', Math.cos(a) * 1.4, 0.4, Math.sin(a) * 1.4, {parent: bTop, seg: 5}); } add(new THREE.TorusGeometry(1.4, 0.05, 5, 16).rotateX(Math.PI / 2), 'iron', 0, 0.66, 0, {parent: bTop});
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; cyl(0.05, 0.05, 1.3, 'iron', Math.cos(a) * 0.85, 0.8, Math.sin(a) * 0.85, {parent: bTop, seg: 5}); } add(new THREE.ConeGeometry(1.1, 0.8, 12), 'redR', 0, 1.86, 0, {parent: bTop}); add(new THREE.SphereGeometry(0.16, 8, 6), 'iron', 0, 2.34, 0, {parent: bTop});
  const candles = (parent, y) => { cyl(0.62, 0.62, 0.06, 'iron', 0, y + 0.16, 0, {parent, seg: 12}); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, rr = i % 2 ? 0.55 : 0.32; cyl(0.05, 0.05, 0.42, 'white', Math.cos(a) * rr, y + 0.4, Math.sin(a) * rr, {parent, seg: 6}); add(new THREE.ConeGeometry(0.06, 0.2, 5), 'glass', Math.cos(a) * rr, y + 0.72, Math.sin(a) * rr, {parent, mat: {emissive: 1, ei: 1.6}, cast: false}); } };
  candles(bTop, 0.1);
  // огонь
  const flameG = (r, h) => { const g = new THREE.ConeGeometry(r, h, 6, 4); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) / h + 0.5; const bl = 1 + 0.55 * Math.sin(v * Math.PI) * (1 - v); p.setX(i, p.getX(i) * bl + 0.18 * h * v * v * Math.sin(v * 4)); p.setZ(i, p.getZ(i) * bl); } g.translate(0, h / 2, 0); return g; };
  const fO = new THREE.MeshBasicMaterial({color: '#f4661c'}), fY = new THREE.MeshBasicMaterial({color: '#ffc53a'}), fg1 = flameG(0.5, 2.0), fg2 = flameG(0.3, 1.25), fl = [];
  { const rf = rnd(5); for (let i = 0; i < 34; i++) { const h = i < 9 ? HB + 0.2 + 0.5 * rf() : HB - (i - 9) / 25 * (HB - 0.6), a = i * 2.4 + rf(), r = i < 9 ? 0.7 : lerp(1.95, 1.12, h / HB) + 0.05; const g = new THREE.Group(); g.position.set(Math.cos(a) * r, h, Math.sin(a) * r); bGr.add(g); const m1 = new THREE.Mesh(fg1, fO), m2 = new THREE.Mesh(fg2, fY); m2.position.set(Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3); g.add(m1, m2); fl.push({g, m1, s: 0.8 + 0.7 * rf(), seed: i + 1, d: i < 9 ? 0 : (i - 9) / 25}); } }
  const smo = []; for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(blob(0.8, 500 + i, 0.2, 1.5), new THREE.MeshStandardMaterial({color: '#5b5660', transparent: true, opacity: 0.6, roughness: 1, flatShading: true, depthWrite: false})); m.userData.noLine = true; m.renderOrder = 8; R.add(m); smo.push(m); }
  // ── C: каменные ряды
  const cGr = new THREE.Group(); R.add(cGr); const granM = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1}); const nO = 9, st = Math.PI * 2 / nO;
  const ring = (k, dov, only) => { const h0 = k * HC, r2 = prof(h0), tp = prof(h0 + HC) / r2, r1 = r2 * 0.56, off = k === 1 ? FB - st / 2 : k * 0.35, out = []; for (let i = 0; i < nO; i++) out.push(tint(solid(blockShape(off + i * st, off + (i + 1) * st, r1, r2, dov), HC - 0.02, tp), only ? (i === nO - 1 ? '#d0c1ab' : GD[i % 2]) : GR[Math.floor(hash3(i, k, 9) * 5)])); const core = tint(solid(coreShape(nO, off, r1, dov), HC - 0.02, tp), only ? '#a89684' : GR[(k + 2) % 5], 0.95); return only ? {out, core} : mergeGeometries([...out.map((g) => g.toNonIndexed ? (g.index ? g.toNonIndexed() : g) : g), core.index ? core.toNonIndexed() : core]); };
  const cs = []; for (let k = 0; k < NC; k++) { if (k === 1) { cs.push(null); continue; } const m = new THREE.Mesh(ring(k, true), granM); m.castShadow = m.receiveShadow = true; m.position.y = k * HC; cGr.add(m); cs.push(m); }
  const demo = {}; for (const [n, dov] of [['s', false], ['d', true]]) { const r = ring(1, dov, true), g = new THREE.Group(); g.position.y = HC; cGr.add(g); const mk = (geo) => { const m = new THREE.Mesh(geo, granM); m.castShadow = m.receiveShadow = true; g.add(m); return m; }; demo[n] = {g, core: mk(r.core), bl: r.out.map(mk)}; }
  const cTop = new THREE.Group(); cGr.add(cTop); { const y = NC * HC; cTop.position.y = y; const r = prof(y); cyl(r + 0.42, r, 0.3, 'granN', 0, 0.15, 0, {parent: cTop, seg: 18}); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; cyl(0.04, 0.04, 0.55, 'iron', Math.cos(a) * (r + 0.32), 0.58, Math.sin(a) * (r + 0.32), {parent: cTop, seg: 5}); } add(new THREE.TorusGeometry(r + 0.32, 0.05, 5, 18).rotateX(Math.PI / 2), 'iron', 0, 0.86, 0, {parent: cTop});
    cyl(0.95, 0.95, 0.4, 'redR', 0, 0.5, 0, {parent: cTop, seg: 8}); cyl(0.84, 0.84, 1.05, 'glass', 0, 1.22, 0, {parent: cTop, seg: 8, mat: glass}); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; cyl(0.055, 0.055, 1.05, 'iron', Math.cos(a) * 0.86, 1.22, Math.sin(a) * 0.86, {parent: cTop, seg: 5}); } add(new THREE.ConeGeometry(1.12, 0.75, 8), 'redR', 0, 2.1, 0, {parent: cTop}); add(new THREE.SphereGeometry(0.17, 8, 6), 'iron', 0, 2.55, 0, {parent: cTop}); }
  const wn = [[5, 0.25], [9, -0.2], [13, 0.2]].map(([k, a]) => { const r = prof(k * HC + 0.3) + 0.01, m = box(0.42, 0.55, 0.16, 'glass', Math.sin(a) * r, k * HC + 0.3, Math.cos(a) * r, {parent: cGr, mat: glass, cast: false}); m.rotation.y = a; return {m, k}; });
  // раствор, молочная муть, известь и глина
  const mM = new THREE.MeshStandardMaterial({color: '#efeadb', roughness: 1}); const mor = new THREE.Mesh(new THREE.CylinderGeometry(prof(2 * HC) * 0.97, prof(2 * HC) * 0.98, 0.16, 28), mM); mor.position.y = 2 * HC + 0.07; mor.castShadow = mor.receiveShadow = true; R.add(mor);
  const milk = []; for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(blob(0.6, 700 + i, 0.25, 1.4, 1.5, 0.35, 1.1), new THREE.MeshBasicMaterial({color: '#f3f1e6', transparent: true, opacity: 0.5, depthWrite: false})); m.userData.noLine = true; m.renderOrder = 7; R.add(m); milk.push(m); }
  const lime = add(blob(0.85, 41, 0.25, 1.5), 'limeW', 0, 0, 0, {parent: R}), clay = add(blob(0.8, 43, 0.25, 1.5), 'clayO', 0, 0, 0, {parent: R}), mixB = add(blob(0.95, 45, 0.22, 1.5), 'gravel', 0, 0, 0, {parent: R});
  // ── дуб
  let oakG, oakB; const oak = new THREE.Group(); R.add(oak); { const P = []; for (let i = 0; i <= 14; i++) { const h = i / 14 * 7.2; P.push(new THREE.Vector2(prof(h) + 0.16 + 0.35 * Math.exp(-h / 0.5), h)); } const g = new THREE.LatheGeometry(P, 18); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), h = p.getY(i), k = 1 + 0.05 * Math.sin(a * 6) + 0.16 * Math.exp(-h / 0.8) * Math.sin(a * 5 + 1); p.setX(i, x * k); p.setZ(i, z * k); } g.computeVertexNormals(); oakG = g; const n = p.count; oakB = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const h = p.getY(i); oakB[3 * i] = p.getX(i) / (prof(h) + 0.16); oakB[3 * i + 1] = h; oakB[3 * i + 2] = p.getZ(i) / (prof(h) + 0.16); } const tm = add(g, 'bark', 0, 0, 0, {parent: oak, mat: DS}); tm.frustumCulled = false; }
  const crown = new THREE.Group(); crown.position.y = 7.5; oak.add(crown); [[0, 1.6, 0, 2.3], [-2.2, 0.7, 0.4, 1.8], [2.3, 0.9, 0.2, 1.9], [0.3, 0.5, 1.6, 1.7], [-1.1, 2.6, -0.3, 1.5], [1.3, 2.7, 0.3, 1.4], [-3.4, 0.0, 0, 1.1], [3.5, 0.2, -0.2, 1.15]].forEach((c, i) => add(blob(c[3], 800 + i * 3, 0.2, 1.7), i % 2 ? 'leaf' : 'leaf2', c[0], c[1], c[2], {parent: crown}));
  // ── брызги и вода, взбегающая по башне
  const NS = 420, spM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.13, 0), new THREE.MeshStandardMaterial({color: '#f4fafc', flatShading: true, roughness: 0.8, emissive: '#cfe6ee', emissiveIntensity: 0.35}), NS); spM.frustumCulled = false; spM.userData.noLine = true; scene.add(spM); const spr = [], rs = rnd(9); for (let i = 0; i < NS; i++) spr.push({a: Math.PI + (rs() - 0.5) * 2.7, v: 0.12 + 0.88 * rs(), o: 0.3 + 1.5 * rs() * rs(), d: 0.28 * rs(), s: 0.5 + 1.9 * rs() * rs()}); const mt = new THREE.Matrix4(), qI = new THREE.Quaternion(), eu = new THREE.Euler(), vS = new THREE.Vector3(), vP = new THREE.Vector3();
  const NU = 22, NV = 14, shG = new THREE.BufferGeometry(); { const I = []; for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } shG.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NU + 1) * (NV + 1) * 3), 3)); shG.setIndex(I); }
  const sheet = new THREE.Mesh(shG, new THREE.MeshStandardMaterial({color: '#c9e9f4', transparent: true, opacity: 0.82, roughness: 0.4, flatShading: true, side: THREE.DoubleSide})); sheet.frustumCulled = false; sheet.renderOrder = 7; R.add(sheet);
  // ── стрелка, цепь, баржа
  const arrow = (role) => { const s = new THREE.Shape(); s.moveTo(0, -0.17); s.lineTo(1.1, -0.17); s.lineTo(1.1, -0.42); s.lineTo(1.85, 0); s.lineTo(1.1, 0.42); s.lineTo(1.1, 0.17); s.lineTo(0, 0.17); s.closePath(); return new THREE.Mesh(new THREE.ExtrudeGeometry(s, {depth: 0.1, bevelEnabled: false}), new THREE.MeshBasicMaterial({color: role})); };
  const ar = arrow('#ffd54a'); R.add(ar);
  const chain = new THREE.Group(); R.add(chain); for (let i = 0; i < 34; i++) { const m = add(new THREE.TorusGeometry(0.17, 0.055, 6, 10), 'iron', 0, 0.3 + i * 0.27, 0, {parent: chain}); m.scale.y = 1.35; m.rotation.y = i % 2 ? Math.PI / 2 : 0; } add(new THREE.TorusGeometry(0.3, 0.09, 6, 12, Math.PI * 1.4), 'iron', 0, 0, 0, {parent: chain, rot: [0, 0, 2.6]});
  const barge = new THREE.Group(); scene.add(barge); { const h = new THREE.Shape(); h.moveTo(-5, 1.1); h.lineTo(5.6, 1.3); h.quadraticCurveTo(4.8, -0.6, 3.6, -0.8); h.lineTo(-4.2, -0.8); h.closePath(); add(new THREE.ExtrudeGeometry(h, {depth: 3.6, bevelEnabled: false}), 'hull', 0, 0, -1.8, {parent: barge}); box(10.2, 0.16, 3.9, 'hullW', 0.2, 1.28, 0, {parent: barge}); cyl(0.14, 0.2, 9, 'timberD', -3.4, 5.4, 0, {parent: barge, seg: 7}); const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(-3.4, 1.2, -3.8, 0.4); s.lineTo(-0.2, 7); s.closePath(); add(new THREE.ShapeGeometry(s, 6), 'sail', -3.5, 2.4, 0, {parent: barge, mat: DS}); }
  // ── D: новый маяк рядом
  const dGr = new THREE.Group(); dGr.position.set(9.6, 0.35, -7.5); scene.add(dGr); const ND = 22, HD = 18, dr = (h) => 1.15 + 0.85 * Math.exp(-h / 5.5), dRings = []; cyl(2.55, 2.65, 2.6, 'granN2', 0, 0.6, 0, {parent: dGr, seg: 20}); const dBase = dGr.children[0];
  for (let i = 0; i < ND; i++) { const h = HD / ND, y = i * h; dRings.push(cyl(dr(y + h), dr(y), h - 0.02, i % 2 ? 'granN' : 'stone', 0, 1.9 + y + h / 2, 0, {parent: dGr, seg: 18})); }
  const dTop = new THREE.Group(); dTop.position.y = 1.9 + HD; dGr.add(dTop); cyl(1.75, 1.2, 0.5, 'granN2', 0, 0.25, 0, {parent: dTop, seg: 18}); cyl(1.05, 1.05, 1.9, 'glass', 0, 1.45, 0, {parent: dTop, seg: 10, mat: glass}); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; cyl(0.06, 0.06, 1.9, 'iron', Math.cos(a) * 1.07, 1.45, Math.sin(a) * 1.07, {parent: dTop, seg: 5}); } add(new THREE.ConeGeometry(1.35, 0.9, 10), 'redR', 0, 2.85, 0, {parent: dTop});
  for (const k of [4, 9, 14, 19]) box(0.36, 0.6, 0.16, 'glassDark', 0.3, 0, dr(k * HD / ND) - 0.06, {parent: dRings[k], cast: false});

  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.5 + 0.1 * i); });
    // море
    { const p = surfG.attributes.position, wh = q.wh ?? 0; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = WAVE(q, x, z, t); p.setY(i, y); let f = 0; if (wh > 0.05) f = sm((hump(x - q.wx + 0.05 * z, wh) / wh - 0.62) / 0.3) * cl(1 - (-z - 14) / 30) * cl(wh / 1.2); const d = Math.hypot(x, z - ZT), d2 = Math.hypot(x - 9.6, z + 7.5); f = Math.max(f, 0.75 * sm((5.2 - d) / 1.1) * cl(1 - 1.0 * (q.lvl ?? 0)), 0.7 * sm((4.4 - d2) / 1)); f = Math.max(f, 0.5 * sm((y - (q.lvl ?? 0) - 0.75 * (q.A ?? 0.3)) / 0.25) * sm(((q.A ?? 0.3) - 0.4) / 0.3)); cT.copy(cSea).lerp(cFo, f); sCol[3 * i] = cT.r; sCol[3 * i + 1] = cT.g; sCol[3 * i + 2] = cT.b; } p.needsUpdate = true; surfG.attributes.color.needsUpdate = true; surfG.computeVertexNormals();
      const s = sliceG.attributes.position, e = edgeG.attributes.position; for (let i = 0; i <= NXS; i++) { const x = s.getX(2 * i), y = WAVE(q, x, 0, t), k = wh > 0.05 ? sm((hump(x - q.wx, wh) / wh - 0.5) / 0.4) * cl(wh / 2) : 0; s.setY(2 * i, y); e.setXYZ(2 * i, x, y + 0.03, 0.12); e.setXYZ(2 * i + 1, x, y - 0.1 - 0.45 * k, 0.12); } s.needsUpdate = true; e.needsUpdate = true; }
    kel.forEach((g, i) => { g.rotation.z = 0.12 * Math.sin(t * 0.9 + i); });
    far.position.set(-34 + 0.5 * t, 0.4 + 0.3 * Math.sin(t), -120); far.rotation.z = 0.05 * Math.sin(t * 0.8);
    rockSet(q.und ?? 0); life.forEach((l) => { l.g.visible = !(l.own && (q.und ?? 0) > 0.02 && l.y > -4.4); }); chunks.forEach((c, i) => { const u = cl((q.und ?? 0) * 1.7 - 0.08 * i - 0.05), v = u * u; c.m.visible = u > 0.01; c.m.position.set(c.x - 0.5 * u - (c.x > 0 ? -1.2 * u : 1.6 * u), lerp(-1.8, bedY(c.x) + 0.3, v), Math.min(-0.4, c.z)); c.m.rotation.set(2 * u + i, i, 3 * u); });
    // A
    const a = q.a ?? 0, aw = q.aw ?? 0; aGr.visible = a > 0.001;
    Apr.forEach((P, i) => { const n = Apr.length, k = sm(cl(a * (n + 2) - i * 1.0) ); const u = cl(aw * 1.5 - 0.04 * (n - i)); P.g.visible = k > 0.01; const e = sm(u), fallY = BED - YB + P.y1; const y = u <= 0 ? P.y + (1 - k) * 5 : lerp(P.y, fallY, cl(u * u * 1.0)) + P.up * Math.sin(Math.PI * Math.min(1, u * 1.0)) * (1 - u); P.g.position.set(lerp(0, P.x1, 1 - (1 - u) * (1 - u)), y, lerp(0, P.z1, e)); P.g.rotation.set(P.rx * e, 0, -P.rz * e); P.g.scale.setScalar((u <= 0 ? lerp(0.4, 1, k) : 1 - 0.25 * e)); });
    // B
    const b = q.b ?? 0, fi = q.fire ?? 0, bf = q.bf ?? 0; bGr.visible = b > 0.001 && bf < 0.999;
    stv.forEach((s) => { const k = sm(cl(b * 1.9 - 0.6 * (s.i * 7 % NB) / NB)); const u = cl(bf * 1.6 - 0.6 * (s.i * 5 % NB) / NB); s.m.visible = k > 0.01; s.m.scale.set(1, Math.max(0.01, k), 1); const n = [Math.sin(s.a), Math.cos(s.a)]; s.m.position.set(n[0] * 5 * u, -11.5 * u * u, n[1] * (n[1] > 0 ? 2 : 5) * u); s.m.rotation.set(n[1] * 1.2 * u, 0, -n[0] * 1.2 * u); });
    bBands.forEach((m, i) => { const k = sm(cl(b * 4 - 2.4 - 0.4 * i)); m.visible = k > 0.01 && bf < 0.03; m.scale.set(1 + 0.6 * (1 - k), 1, 1 + 0.6 * (1 - k)); });
    { const k = sm(cl(b * 4 - 3)); bTop.visible = k > 0.01 && bf < 0.45; bTop.position.set(2 * bf * bf * 6, HB + (1 - k) * 3 - 60 * bf * bf, 0); bTop.rotation.z = -2.5 * bf; }
    oakM.forEach((m, i) => m.color.copy(oakC[i]).lerp(coal, 0.9 * sm(cl(fi * 1.2 - 0.15))));
    fl.forEach((f) => { const on = sm(cl(fi * 2.0 - f.d * 0.95)) * cl(1 - bf * 2.4); f.g.visible = on > 0.02; const w = 1 + 0.16 * Math.sin(t * 5.1 + f.seed * 7) + 0.1 * Math.sin(t * 8.3 + f.seed * 3); f.g.scale.set(f.s * (0.6 + 0.4 * on), f.s * w * Math.max(0.01, on), f.s * (0.6 + 0.4 * on)); f.g.rotation.y = f.seed * 2 + 0.25 * Math.sin(t * 2.2 + f.seed); f.m1.rotation.z = 0.08 * Math.sin(t * 4 + f.seed * 5); });
    smo.forEach((m, i) => { const u = ((t * 0.16 + i / smo.length) % 1 + 1) % 1, on = sm(cl(fi * 2.2 - 0.3)) * cl(1 - bf * 0.9); m.visible = on > 0.02; m.position.set(0.4 * Math.sin(i * 2) + 6 * u * u + u, HB + 1.6 + 8 * u - 5 * bf, 0.4 * Math.cos(i * 3)); m.scale.setScalar(0.5 + 2.2 * u); m.material.opacity = 0.62 * on * Math.sin(Math.PI * u); m.rotation.set(u + i, i, u); });
    // C
    const c = q.c ?? 0, cs2 = c + 1.5 * cl((c - 2) / 3), grow = (e) => Math.max(0.01, Math.min(1, e * 5)), tp = q.tp ?? 0, l1 = sm(cl(tp / 0.5)), l2 = cl((tp - 0.5) / 0.5), CUT = 5; cGr.visible = c > 0.01; const sway = (q.sw ?? 0) * 0.05 * Math.sin(t * 2.6); cGr.rotation.z = sway;
    const barX = lerp(24, 10.5, sm(cl(tp / 0.42))) + 26 * l2 * l2, barY = 0.35 + 0.6 * WAVE({A: q.A ?? 0.3}, 10, -8, t); barge.visible = tp > 0.001 && tp < 0.999; barge.position.set(barX, barY, -9.5);
    const off = (y) => { const X = barX + 1.6 - 0, Y = barY + 1.4 - YB - CUT * HC; return [l1 >= 1 ? X : X * sm(cl(l1 * 1.6 - 0.6)), y + (l1 >= 1 ? Y : lerp(4.6 * sm(cl(l1 * 1.7)), Y, sm(cl(l1 * 2.2 - 1.2)))), l1 >= 1 ? -5.5 : -5.5 * sm(cl(l1 * 1.6 - 0.6))]; };
    cs.forEach((m, k) => { if (!m) return; const e = sm(cl(k < 2 ? c - k : (cs2 - k) / 2.5)); m.scale.setScalar(grow(e)); m.visible = e > 0.01; let P = [0, k * HC + (1 - e) * 3.5, 0]; if (k >= CUT && tp > 0) P = off(k * HC); m.position.set(...P); if (k >= CUT && tp >= 0.999) m.visible = false; });
    { const e = sm(cl((cs2 - NC) / 2.5)); cTop.scale.setScalar(grow(e)); cTop.visible = e > 0.01 && tp < 0.999; const P = tp > 0 ? off(NC * HC) : [0, NC * HC + (1 - e) * 3, 0]; cTop.position.set(...P); }
    wn.forEach(({m, k}) => { m.visible = c > k + 1.9 && tp < 0.999 && (q.oak ?? 0) < 0.35; m.userData.p ??= m.position.clone(); if (tp > 0) { const P = off(m.userData.p.y); m.position.set(m.userData.p.x + P[0], P[1], m.userData.p.z + P[2]); } else m.position.copy(m.userData.p); });
    // подопытный ряд
    const c1 = cl(c - 1), dv = q.dv ?? 0, pu = q.pull ?? 0, tug = q.tug ?? 0; demo.s.g.visible = c1 > 0.01 && dv < 0.4; demo.d.g.visible = c1 > 0.01 && dv > 0.02; const fx = Math.cos(FB), fz = Math.sin(FB);
    demo.s.core.visible = dv < 0.12; demo.s.core.position.y = (1 - sm(c1)) * 3.5; demo.s.core.scale.setScalar(grow(sm(c1))); demo.s.bl.forEach((m, i) => { const up = sm(cl(dv * 6 - 0.12 * i)); m.position.set(0, (1 - sm(cl(c1 * 1.8 - 0.09 * i))) * 3.5 + up * 3.5, 0); m.rotation.set(0, 0, 0); m.scale.setScalar(Math.max(0.01, (1 - up) * grow(sm(cl(c1 * 1.8 - 0.09 * i))))); m.visible = up < 0.98; if (i === 0) { const u = pu; m.visible = m.visible && u < 0.98; m.position.x += fx * 5.2 * u; m.position.z += fz * 3.7 * u; m.position.y += 0.35 * Math.sin(Math.PI * cl(u * 1.6)) - 4.2 * cl(u * 1.5 - 0.5) ** 2; m.rotation.x = 0.7 * u; } });
    demo.d.core.visible = dv >= 0.12; demo.d.core.position.y = 0; demo.d.bl.forEach((m, i) => { const e = sm(cl(dv * 5.2 - 1.2 - 0.36 * i)); m.visible = e > 0.01; m.scale.setScalar(grow(e)); m.position.set(0, (1 - e) * 3.2, 0); if (i === 0 && tug > 0) { const j = tug * (0.035 + 0.025 * Math.sin(t * 9)); m.position.x = fx * j; m.position.z = fz * j; } });
    { const on = Math.max(sm(cl(tug * 3)), pu > 0.001 && pu < 0.9 ? sm(cl(pu * 8)) * 0 : 0); ar.visible = on > 0.02; const g = 0.12 * Math.sin(t * 9) * tug; ar.position.set(fx * (2.55 + g), HC + 0.24, fz * (2.55 + g)); ar.rotation.set(0, -FB, 0); ar.rotation.order = 'YXZ'; ar.rotation.x = -1.15; ar.scale.setScalar(Math.max(0.01, on)); }
    // раствор
    const ml = q.ml ?? 0, mx = q.mx ?? 0, hd = q.hd ?? 0; { const m1 = ml > 0.001 && mx < 0.01 ? 1 - sm(cl(ml * 1.3 - 0.2)) : 0, m2 = sm(cl(mx * 5 - 4)); const v = Math.max(m1, m2); mor.visible = v > 0.02 && c < 2.6; mor.scale.set(v, 1, v); cT.set(m2 > 0 ? '#9a968e' : '#efeadb').lerp(new THREE.Color('#625c5b'), m2 > 0 ? hd : 0); mM.color.copy(cT); }
    milk.forEach((m, i) => { const u = cl(ml * 1.2 - 0.02 * i), a = i * 2.4 + 0.6 * u, r = 1.5 + 3.2 * u * (0.6 + 0.4 * hash3(i, 1, 4)); m.visible = u > 0.02 && u < 0.99 && mx < 0.01; m.position.set(Math.cos(a) * r, 2 * HC + 0.25, Math.min(3.5, Math.sin(a) * r)); m.scale.setScalar(0.5 + 1.2 * u); m.material.opacity = 0.75 * Math.sin(Math.PI * u); });
    { const i1 = sm(cl(mx * 5)), j = sm(cl(mx * 3.4 - 1.4)), dn = sm(cl(mx * 5 - 3.3)); lime.visible = clay.visible = i1 > 0.01 && j < 0.97; lime.position.set(lerp(-1.75, -0.3, j), 4.0 + 0.08 * Math.sin(t * 2), 1.6 * (1 - j) + 0.4); clay.position.set(lerp(1.75, 0.3, j), 4.0 + 0.08 * Math.sin(t * 2 + 1), 1.6 * (1 - j) + 0.4); lime.scale.setScalar(Math.max(0.01, i1)); clay.scale.setScalar(Math.max(0.01, i1)); lime.rotation.y = t * 0.6; clay.rotation.y = -t * 0.6; mixB.visible = j > 0.9 && mx < 0.99; mixB.position.set(0, lerp(4.1, 1.1, dn), 0.4 * (1 - dn)); mixB.scale.set(1.25 + 0.9 * dn, 1.25 - 1.0 * dn, 1.25 + 0.9 * dn); mixB.rotation.y = t * 0.6; }
    // дуб
    { const k = q.oak ?? 0; oak.visible = k > 0.01; if (oak.visible) { const top = 7.2 * sm(cl(k * 1.5)) + 0.02, p = oakG.attributes.position; for (let i = 0; i < p.count; i++) { const h = Math.min(oakB[3 * i + 1], top), rr = prof(h) + 0.16; p.setXYZ(i, oakB[3 * i] * rr, h, oakB[3 * i + 2] * rr); } p.needsUpdate = true; oakG.computeVertexNormals(); } crown.scale.setScalar(Math.max(0.01, 1.28 * sm(cl(k * 1.9 - 0.9)))); crown.visible = k > 0.48; crown.rotation.z = 0.03 * Math.sin(t * 1.5); }
    // брызги
    { const sp = q.sp ?? 0, H = q.sh ?? 6; spM.visible = sp > 0.001 && sp < 0.999; if (spM.visible) { spr.forEach((s, i) => { const u = cl((sp - s.d) / (1 - s.d)), y = 4 * u * (1 - u) * H * s.v, r = 1.7 + (0.6 + 5.2 * s.o * (1.25 - s.v)) * u, sc = s.s * (u > 0 && u < 1 ? 1 : 0) * Math.min(1, 6 * u) * Math.min(1, 5 * (1 - u)) * (H / 7); vP.set(Math.cos(s.a) * r - 0.4, 0.4 + y, Math.min(-0.3, ZT + Math.sin(s.a) * r * 0.85)); eu.set(i + 3 * u, i, 2 * u); mt.compose(vP, qI.setFromEuler(eu), vS.setScalar(Math.max(0.001, sc))); spM.setMatrixAt(i, mt); }); spM.instanceMatrix.needsUpdate = true; } }
    { const up = q.up ?? 0; sheet.visible = up > 0.02; if (sheet.visible) { const p = shG.attributes.position; for (let i = 0; i <= NU; i++) { const a = Math.PI + lerp(-1.65, 1.35, i / NU), ed = Math.sin(Math.PI * i / NU); for (let j = 0; j <= NV; j++) { const top = 7.6 * up * (0.35 + 0.65 * ed) * (0.9 + 0.12 * Math.sin(i * 1.9 + t * 3)), h = j / NV * top, r = prof(Math.max(0, h)) + 0.1 + 0.35 * ed * Math.exp(-h / 1.2) + 1.5 * up * ed * Math.pow(j / NV, 5); p.setXYZ(i * (NV + 1) + j, Math.cos(a) * r, h - 0.3, Math.sin(a) * r); } } p.needsUpdate = true; shG.computeVertexNormals(); } }
    // цепь
    { const ch = q.ch ?? 0; chain.visible = ch > 0.01; const tens = ch > 0.3 && ch < 0.8 ? 1 : 0; chain.position.set(0.5 + 0.02 * tens * Math.sin(t * 22), CUT * HC + 0.32 + (ch < 0.3 ? 8 * (1 - sm(ch / 0.3)) : ch > 0.8 ? 10 * sm((ch - 0.8) / 0.2) : 0), 1.0); }
    // D
    { const d = q.d ?? 0; dGr.visible = d > 0.002; const e0 = sm(cl(d * 8)); dBase.scale.set(1, Math.max(0.01, e0), 1); dRings.forEach((m, i) => { const k = sm(cl(((d - 0.08) / 0.84 * (ND + 3) - i) / 3)); m.scale.setScalar(grow(k)); m.visible = k > 0.01; m.userData.y ??= m.position.y; m.position.y = m.userData.y + (1 - k) * 4; }); const k = sm(cl((d - 0.86) / 0.14)); dTop.scale.setScalar(grow(k)); dTop.visible = k > 0.01; dTop.position.y = 1.9 + HD + (1 - k) * 4; }
  };
  animate({t: 0, a: 1});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
