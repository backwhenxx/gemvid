// @ts-nocheck
// Мир «Кактус» (26.12, «Хм, интересно!», Ф3 «собери природу»). 1 ед. = 1 м. Пустыня Сонора, один предмет в центре:
// дерево → голый ствол → зелёный столб → гармошка → рёбра → иголки → руки = сагуаро.
// loc 0 — целая земля; loc 1 — разрез земли (грань z = FZ) с корнями.
// Ствол: H, R, pl (глубина складок 0..0.25), gr (зелень снизу вверх), pale, bn (изгиб, рад на вершине), op (клин-разрез, рад), cap (срез сверху), rb (прутья 0..1), bite, sp (иголки), arm
// Дерево: tree, wilt, fall, lv, br; вода: vap, rain, pud, wd (мокрый слой), rd/rw (корни вглубь/вширь), suck, crack, jet; прочее: ray, pv/po/air/pvap, night, fam, rul
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeKit, rnd, sm, lerp, hash3, vnoise, hills, cutFace, ground} from '../kit';

export const NEAR = 0.6;
const cl = (v) => Math.min(1, Math.max(0, v));
const FZ = 0.8, NP = 16;

export const T = {
  crown: [1.2, 6.2, 1], pile: [1.1, 0.2, 1.9], trunk: [0.35, 4.6, 0.4], deep: [0.5, -3.4, FZ + 0.1], wide: [2.6, -0.32, FZ + 0.1], wideL: [-2.8, -0.32, FZ + 0.1],
  crack: [0.1, 4.2, 0.9], pleat: [0.42, 1.95, 0.5], rod: [0.12, 3.6, 0.5], rodC: [0.3, 2.0, 0.3], bite: [0.3, 2.4, 0.5], spine: [0.42, 3.4, 0.5], pore: [0.2, 4.0, 0.62], top: [0, 12, 0], arm: [2.0, 6.6, 0], shade: [-0.1, 3.9, 0.62],
};
export const CAMS = {
  put0: {pos: [5, 4.5, 21], look: [0, 3.6, 0], fov: 44},
  put1: {pos: [3.5, 4, 18], look: [0, 3.9, 0], fov: 44},
  cr0: {pos: [-4, 4.5, 14], look: [0, 4.8, 0], fov: 44},
  cr1: {pos: [-3, 5, 12.5], look: [0, 5.0, 0], fov: 44},
  pile0: {pos: [3.5, 3.6, 9.5], look: [0.2, 0.9, 0], fov: 44},
  pile1: {pos: [2.6, 3.2, 8.6], look: [0.3, 0.8, 0.4], fov: 44},
  hung0: {pos: [-3, 3.4, 16], look: [0.4, 3.0, 0], fov: 44},
  hung1: {pos: [-2, 3.2, 14.5], look: [0.6, 3.0, 0], fov: 44},
  gr0: {pos: [4, 3.2, 14], look: [0, 3.2, 0], fov: 44},
  gr1: {pos: [-3.5, 3.0, 14.5], look: [0, 3.6, 0], fov: 44},
  dry0: {pos: [2.5, 3.6, 16], look: [0, 1.0, 0], fov: 44},
  dry1: {pos: [1.5, 3.2, 14.5], look: [0, 0.2, 0], fov: 44},
  root0: {pos: [1.5, 3.0, 13], look: [0, 0.4, 0], fov: 44},
  root1: {pos: [0.5, 5.0, 24], look: [0, 1.9, 0], fov: 46},
  rootM0: {pos: [3.4, 1.6, 7.6], look: [1.8, 0.35, 0.8], fov: 42},
  rootM1: {pos: [3.0, 1.4, 6.8], look: [2.1, 0.3, 0.8], fov: 42},
  fl0: {pos: [2, 3.0, 17], look: [0, 3.2, 0], fov: 44},
  fl1: {pos: [1, 3.4, 12.5], look: [0, 3.9, 0], fov: 44},
  cap0: {pos: [2.2, 5.3, 4.2], look: [0, 1.75, 0], fov: 42},
  cap1: {pos: [-1.6, 5.4, 4.2], look: [0, 1.75, 0], fov: 42},
  ac0: {pos: [2.6, 4.2, 9.5], look: [0, 3.9, 0], fov: 44},
  ac1: {pos: [1.0, 4.2, 10.5], look: [0, 3.9, 0], fov: 44},
  bend0: {pos: [-3, 3.2, 17], look: [0.6, 3.6, 0], fov: 44},
  bend1: {pos: [-2, 3.0, 19], look: [1.6, 3.5, 0], fov: 44},
  rib0: {pos: [1.4, 3.6, 9.5], look: [0, 3.0, 0], fov: 44},
  rib1: {pos: [-1.2, 4.6, 9.2], look: [0, 4.0, 0], fov: 44},
  bite0: {pos: [3.0, 2.6, 9.5], look: [0, 2.6, 0], fov: 44},
  bite1: {pos: [1.8, 2.2, 8.0], look: [0, 2.3, 0], fov: 44},
  sp0: {pos: [2.6, 1.8, 7.0], look: [0, 2.2, 0], fov: 44},
  sp1: {pos: [1.6, 5.0, 7.0], look: [0, 4.4, 0], fov: 44},
  sm0: {pos: [1.9, 4.2, 3.6], look: [0.05, 3.7, 0.3], fov: 40},
  sm1: {pos: [1.4, 4.1, 3.0], look: [0.1, 3.75, 0.3], fov: 40},
  po0: {pos: [1.0, 4.3, 4.9], look: [0.05, 4.0, 0], fov: 42},
  po1: {pos: [0.5, 4.2, 4.3], look: [0.05, 4.0, 0], fov: 42},
  nt0: {pos: [-2.0, 2.4, 13], look: [0, 4.6, 0], fov: 46},
  end0: {pos: [5, 2.2, 24], look: [0, 5.6, 0], fov: 46},
  end1: {pos: [2, 2.0, 25], look: [0, 5.8, 0], fov: 46},
  arm0: {pos: [-3, 3.2, 21], look: [0.2, 6.0, 0], fov: 46},
  arm1: {pos: [-5, 3.0, 22], look: [0.2, 6.0, 0], fov: 46},
  q0: {pos: [-6, 5, 28], look: [0, 7.6, 0], fov: 46},
  q1: {pos: [-3, 5, 30], look: [0, 7.6, 0], fov: 46},
  cover: {pos: [4, 2.2, 22], look: [0, 5.2, 0], fov: 46},
};
export const ORBITS = {
  hook: {c: [0, 3.9, 0], r: [17, 11.5], h: [3.5, 0.3], a: [-70, 34], fov: 44},
  mid: {c: [0, 4.2, 0], r: [12, 12], h: [1.5, 0.6], a: [-60, 45], fov: 44},
  fin: {c: [0, 5.6, 0], r: [30, 23], h: [5, -2.5], a: [-38, 16], fov: 46},
};

const S = (x, z) => { const d = Math.hypot(x, z), k = sm(cl((d - 9) / 16)); return k * (vnoise(x * 0.09 + 5, 1, z * 0.09) - 0.45) * 2.2; };

export function build(scene, sky) {
  const K = makeKit(scene, {sand2: '#e8c48a', mesa: '#c07a56', mesaT: '#d8986a', shrub: '#9aa65e', shrub2: '#b9ab62', soilA: '#d8a870', soilB: '#b9805a', soilC: '#8f6a5c', soilD: '#6f6070',
    rootD: '#6b4a34', rootW: '#fff0cc', rod: '#b58a5c', pulp: '#cfe39a', blue: '#3f9fe8', bark: '#8a644c', spine: '#fff3d0', pore: '#24402a', lip: '#8fd07a', ruleY: '#ffcc3d', rock2: '#b98a6c', branch: '#8a644c'});
  const {add, box, cyl, blob, cloud, tube, M} = K;
  const inst = (geo, n, material, parent = scene) => { const m = new THREE.InstancedMesh(geo, material, n); m.frustumCulled = false; parent.add(m); return m; };
  const o3 = new THREE.Object3D();

  // ── земля: задняя часть, передняя часть (прячется в разрезе), грань со слоями
  const sandM = M('sand2'), sandM0 = sandM.color.clone(), sandWet = new THREE.Color('#b98f62');
  const back = ground(K, (x, z) => S(x, z + FZ), 'sand2', -70, 70, -70, 1.6); back.position.z = FZ;
  const front = new THREE.Group(); scene.add(front);
  const fr = ground(K, (x, z) => S(x, z + FZ + 44), 'sand2', -70, 70, -44, 1.6); fr.position.z = FZ + 44; front.add(fr);
  { const p = fr.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) < -43.99) p.setY(i, S(p.getX(i), FZ)); fr.geometry.computeVertexNormals(); }
  const faceG = new THREE.Group(); scene.add(faceG);
  { const kids0 = scene.children.length; cutFace(K, ['soilA', 'soilB', 'soilC', 'soilD'], (k, x) => k === 0 ? S(x, FZ) : k === 4 ? -16 : -[0, 1.5, 3.6, 6.8][k] + 0.25 * Math.sin(x * 0.5 + k * 2), -60, 60, [], FZ, 1);
    scene.children.slice(kids0).forEach((m) => faceG.add(m));
    const rr = rnd(5); for (let i = 0; i < 46; i++) { const x = lerp(-15, 15, rr()), y = -1 - rr() * 8; if (Math.abs(x) < 1.2) continue; add(blob(0.12 + rr() * 0.25, i, 0.25, 1.4, 1.3, 0.8, 0.5, 0), i % 2 ? 'rock2' : 'stone', x, y, FZ + 0.02, {parent: faceG, cast: false}); } }
  const wetB = add(new THREE.PlaneGeometry(1, 1), 'soilA', 0, 0, FZ + 0.06, {parent: faceG, cast: false, material: new THREE.MeshStandardMaterial({color: '#4f7fa6', transparent: true, opacity: 0.75, roughness: 1}), ro: 2});

  // ── даль: холмы, столовые горы, кусты, камни, облака
  hills(K, 'mesaT', -62, -125, (x, z) => -2 + 7 * vnoise(x * 0.04 + 3, 2, z * 0.05), 7);
  for (const [x, z, r0, h] of [[-46, -88, 17, 20], [30, -98, 24, 26], [74, -86, 16, 15], [-92, -100, 24, 18]]) { cyl(r0 * 0.7, r0 * 1.3, h, 'mesa', x, h / 2 - 1, z, {seg: 11, cast: false}); cyl(r0 * 0.68, r0 * 0.72, 3, 'mesaT', x, h + 0.4, z, {seg: 11, cast: false}); }
  const bush = (x, z, s, i, parent) => { const y = S(x, z); add(blob(0.5 * s, i, 0.3, 1.8, 1.2, 0.8, 1.1), i % 2 ? 'shrub' : 'shrub2', x, y + 0.24 * s, z, {parent}); add(blob(0.34 * s, i + 9, 0.3, 1.8, 1.2, 0.9, 1), 'shrub', x + 0.5 * s, y + 0.18 * s, z + 0.2 * s, {parent}); };
  { const rr = rnd(21); for (let i = 0; i < 60; i++) { const x = lerp(-40, 40, rr()), z = -6 - rr() * 45; if (Math.hypot(x, z) > 7) bush(x, z, 0.7 + rr() * 0.9, i, scene); }
    for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, z = 3 + rr() * 9, x = s * (2.6 + rr() * 5 - z * 0.08); bush(x, z, 0.35 + rr() * 0.45, i + 70, front); }
    for (let i = 0; i < 70; i++) { const x = lerp(-9, 9, rr()), z = 1.6 + rr() * 12; if (Math.hypot(x, z) < 2) continue; add(blob(0.07 + rr() * 0.17, i, 0.25, 1.5, 1.3, 0.7, 1, 0), i % 3 ? 'rock2' : 'stone', x, S(x, z) + 0.05, z, {parent: front}); }
    for (let i = 0; i < 40; i++) { const x = lerp(-12, 12, rr()), z = -1.5 - rr() * 8; add(blob(0.1 + rr() * 0.22, i + 200, 0.25, 1.5, 1.3, 0.7, 1, 0), i % 3 ? 'rock2' : 'stone', x, S(x, z) + 0.06, z); } }
  const clouds = new THREE.Group(); scene.add(clouds);
  [[-30, 34, -80, 4], [26, 42, -90, 5], [4, 52, -95, 4.4], [-60, 46, -95, 5], [62, 36, -90, 4]].forEach((c, i) => cloud(clouds, c[0], c[1], c[2], c[3], i * 7));
  // звёзды и луна
  const starM = new THREE.MeshBasicMaterial({color: '#fff6dc', fog: false, transparent: true, opacity: 0, depthWrite: false}), star = inst(new THREE.OctahedronGeometry(1, 0), 170, starM);
  { const rr = rnd(77); for (let i = 0; i < 170; i++) { const a = lerp(-1.25, 1.25, rr()), e = 0.12 + rr() * 0.8, R = 250; o3.position.set(R * Math.sin(a) * Math.cos(e), R * Math.sin(e), -R * Math.cos(a) * Math.cos(e)); o3.scale.setScalar(0.45 + rr() * 0.6); o3.updateMatrix(); star.setMatrixAt(i, o3.matrix); } }
  const moon = add(new THREE.SphereGeometry(9, 20, 14), 'white', 48, 118, -200, {cast: false, recv: false, material: new THREE.MeshBasicMaterial({color: '#fff3d2', fog: false, transparent: true, opacity: 0})});

  // ── предмет: складчатая труба (ствол и руки)
  const bendP = (x, y, z, bn, H, out) => { if (Math.abs(bn) < 1e-4) return out.set(x, y, z); const k = bn / H, a = k * y; return out.set((1 - Math.cos(a)) / k + x * Math.cos(a), Math.sin(a) / k - x * Math.sin(a), z); };
  const v = new THREE.Vector3(), v2 = new THREE.Vector3(), cB = new THREE.Color('#8a644c'), cG = new THREE.Color('#5fae5c'), cGv = new THREE.Color('#3c8450'), cP = new THREE.Color('#b9a878'), cBt = new THREE.Color('#e2eeb0'), c1 = new THREE.Color(), c2 = new THREE.Color();
  const NA = NP * 6, NY = 56;
  const BITES = [[0.5, 1.3, 0.5], [-0.25, 2.5, 0.48], [0.75, 3.3, 0.5], [0.1, 1.0, 0.42], [-0.6, 1.7, 0.5]];
  const skinG = new THREE.BufferGeometry(), SP = new Float32Array((NY + 1) * (NA + 1) * 3), SC = new Float32Array(SP.length);
  { const I = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + 1, c = a + NA + 1, d = c + 1; I.push(a, b, c, b, d, c); } skinG.setAttribute('position', new THREE.BufferAttribute(SP, 3)); skinG.setAttribute('color', new THREE.BufferAttribute(SC, 3)); skinG.setIndex(I); }
  const skinM = new THREE.MeshStandardMaterial({color: '#ffffff', vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide, emissive: '#4f9a5c', emissiveIntensity: 0});
  const skin = new THREE.Mesh(skinG, skinM); skin.castShadow = skin.receiveShadow = true; skin.frustumCulled = false; scene.add(skin);
  const prof = (u, cap, Rr) => { const base = 0.82 + 0.18 * sm(cl(u / 0.2)); if (cap > 0.5) return base; const td = 0.9 / 9, w = cl((u - (1 - td)) / td); return base * (0.97 - 0.05 * sm(cl((u - 0.6) / 0.4))) * Math.sqrt(Math.max(0, 1 - w * w)); };
  const rad = (a, u, y, q) => { let r = q.R * prof(u, q.cap) * (1 + q.pl * Math.cos(NP * a)); if (q.bite > 0) BITES.forEach((b, i) => { const k = sm(cl(q.bite * 5 - i)); if (k <= 0) return; const da = Math.atan2(Math.sin(a - b[0]), Math.cos(a - b[0])) * q.R, d = Math.hypot(da, y - b[1]) / b[2]; if (d < 1) r = lerp(r, q.R * (0.97 - 0.42 * Math.sqrt(1 - d * d)), k); }); return r; };
  // внутренность клина: стенки, сердцевина, прутья
  const inG = new THREE.Group(); scene.add(inG);
  const wallG = new THREE.BufferGeometry(), WP = new Float32Array((NY + 1) * 4 * 3); { const I = []; for (let j = 0; j < NY; j++) for (const o of [0, 2]) { const a = j * 4 + o, b = a + 1, c = a + 4, d = c + 1; I.push(a, b, c, b, d, c); } wallG.setAttribute('position', new THREE.BufferAttribute(WP, 3)); wallG.setIndex(I); }
  const wall = add(wallG, 'pulp', 0, 0, 0, {parent: inG, mat: {side: THREE.DoubleSide}}); wall.frustumCulled = false;
  const mkTube = (ny, na, role, parent) => { const g = new THREE.BufferGeometry(), P = new Float32Array((ny + 1) * na * 3), I = []; for (let j = 0; j < ny; j++) for (let i = 0; i < na; i++) { const a = j * na + i, b = j * na + (i + 1) % na; I.push(a, b, a + na, b, b + na, a + na); } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I); const m = add(g, role, 0, 0, 0, {parent}); m.frustumCulled = false; return {m, g, P, ny, na}; };
  const core = mkTube(24, 14, 'pulp', inG), rods = []; const rodG = new THREE.Group(); scene.add(rodG); for (let i = 0; i < NP; i++) rods.push(mkTube(18, 6, 'rod', rodG));
  const setTube = (T_, cx, cz, r, y0, y1, bn, H) => { let n = 0; for (let j = 0; j <= T_.ny; j++) { const y = lerp(y0, y1, j / T_.ny), rr = j === T_.ny ? 0.02 : r; for (let i = 0; i < T_.na; i++) { const a = i / T_.na * 6.2832; bendP(cx + rr * Math.sin(a), y, cz + rr * Math.cos(a), bn, H, v); T_.P[n++] = v.x; T_.P[n++] = v.y; T_.P[n++] = v.z; } } T_.g.attributes.position.needsUpdate = true; T_.g.computeVertexNormals(); };
  const capG = new THREE.BufferGeometry(), CP = new Float32Array((NA + 2) * 3); { const I = []; for (let i = 0; i < NA; i++) I.push(NA + 1, i, i + 1); capG.setAttribute('position', new THREE.BufferAttribute(CP, 3)); capG.setIndex(I); }
  const cap = add(capG, 'pulp', 0, 0, 0, {mat: {side: THREE.DoubleSide}}); cap.frustumCulled = false;
  const capC = cyl(1, 1, 0.05, 'cloud', 0, 0, 0, {seg: 18, cast: false, material: new THREE.MeshStandardMaterial({color: '#eef6cf', roughness: 1, flatShading: true})});

  // руки: из ствола вбок и вверх
  const ARMS = [[1.45, 4.5, 1.5, 4.8, 0.36, 0], [-1.7, 5.3, 1.35, 3.6, 0.34, 0.18], [0.5, 6.4, 1.2, 2.4, 0.3, 0.4], [-2.6, 4.1, 1.5, 3.0, 0.32, 0.3]];
  const aNP = 12, aNA = 48, aNY = 34;
  const arms = ARMS.map((A) => { const g = new THREE.BufferGeometry(), P = new Float32Array((aNY + 1) * (aNA + 1) * 3), C = new Float32Array(P.length), I = []; for (let j = 0; j < aNY; j++) for (let i = 0; i < aNA; i++) { const a = j * (aNA + 1) + i, b = a + 1, c = a + aNA + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(I); const m = new THREE.Mesh(g, skinM); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return {A, m, g, P, C}; });
  // точка и рамка осевой линии руки на длине s
  const armC = (A, s) => { const dx = Math.sin(A[0]), dz = Math.cos(A[0]), r = 0.75, s1 = A[2] - r, La = r * Math.PI / 2; let o, y, tx, ty; if (s < s1) { o = s; y = 0; tx = 1; ty = 0; } else if (s < s1 + La) { const a = (s - s1) / r; o = s1 + r * Math.sin(a); y = r * (1 - Math.cos(a)); tx = Math.cos(a); ty = Math.sin(a); } else { o = s1 + r; y = r + s - s1 - La; tx = 0; ty = 1; } return {p: [dx * o, A[1] + y, dz * o], n: [dx * -ty, tx, dz * -ty], b: [dz, 0, -dx], t: [dx * tx, ty, dz * tx]}; };
  const setArm = (a, k) => { const A = a.A, L = (A[2] + 0.75 + A[3]) * k; a.m.visible = k > 0.02; if (!a.m.visible) return; let n = 0; const R = A[4] * (0.5 + 0.5 * sm(cl(k * 2)));
    for (let j = 0; j <= aNY; j++) { const s = L * j / aNY, w = cl((s - (L - 0.45)) / 0.45), pr = Math.sqrt(Math.max(0, 1 - w * w)) * (0.8 + 0.2 * sm(cl(s / 1.6))), f = armC(A, s);
      for (let i = 0; i <= aNA; i++) { const an = i / aNA * 6.2832, c = Math.cos(aNP * an), r = R * pr * (1 + 0.11 * c), ca = Math.cos(an) * r, sa = Math.sin(an) * r; c1.copy(cGv).lerp(cG, 0.5 + 0.5 * c); for (let d = 0; d < 3; d++) { a.P[n + d] = f.p[d] + f.n[d] * ca + f.b[d] * sa; } a.C[n] = c1.r; a.C[n + 1] = c1.g; a.C[n + 2] = c1.b; n += 3; } }
    a.g.attributes.position.needsUpdate = a.g.attributes.color.needsUpdate = true; a.g.computeVertexNormals(); };

  // иголки: пучок из 7 тонких конусов вдоль +z
  const spG = (() => { const L = []; for (let i = 0; i < 7; i++) { const l = i ? 0.2 : 0.27, g = new THREE.ConeGeometry(0.013, l, 4, 1); g.translate(0, l / 2, 0); g.rotateX(Math.PI / 2); if (i) { g.rotateX(0.85); g.rotateZ(i / 6 * 6.2832); } L.push(g); } return mergeGeometries(L); })();
  const NSY = 20, spN = NP * NSY, spI = inst(spG, spN + 4 * aNP * 14, M('spine')); spI.castShadow = true;
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), mt = new THREE.Matrix4();
  const setSpines = (q) => { let n = 0; const on = q.sp > 0.01; spI.visible = on; if (!on) return;
    for (let i = 0; i < NP; i++) for (let j = 0; j < NSY; j++) { const u = (j + 0.5 + 0.35 * (i % 2)) / (NSY + 0.4), y = u * q.H, a = i / NP * 6.2832, s = sm(cl(q.sp * 1.6 - u * 0.6)) * (u > 0.985 ? 0 : 1), r = rad(a, u, y, {...q, bite: 0}); bendP(r * Math.sin(a), y, r * Math.cos(a), q.bn, q.H, v); Z.set(Math.sin(a), u > 0.93 ? 0.9 : 0.05, Math.cos(a)).normalize(); Y.set(0, 1, 0); X.crossVectors(Y, Z).normalize(); Y.crossVectors(Z, X); const e = Math.max(1e-4, s * q.ss); mt.makeBasis(X.multiplyScalar(e), Y.multiplyScalar(e), Z.multiplyScalar(e)); mt.setPosition(v); spI.setMatrixAt(n++, mt); }
    ARMS.forEach((A, k) => { const g = q.only && k ? 0 : cl((q.arm * 1.5 - A[5]) / 1), L = (A[2] + 0.75 + A[3]) * sm(g); for (let i = 0; i < aNP; i++) for (let j = 0; j < 14; j++) { const s = L * (j + 0.7) / 14.6, f = armC(A, s), an = i / aNP * 6.2832, w = cl((s - (L - 0.45)) / 0.45), r = A[4] * (0.5 + 0.5 * sm(cl(g * 2))) * Math.sqrt(Math.max(0, 1 - w * w)) * 1.11, ca = Math.cos(an), sa = Math.sin(an); const o = Math.hypot(f.p[0], f.p[2]); const e = o < q.R + 0.12 || g < 0.05 ? 1e-4 : 0.7 * q.sp * q.ss;
      Z.set(f.n[0] * ca + f.b[0] * sa, f.n[1] * ca, f.n[2] * ca + f.b[2] * sa); v.set(f.p[0] + Z.x * r, f.p[1] + Z.y * r, f.p[2] + Z.z * r); Y.set(...f.t); X.crossVectors(Y, Z).normalize(); mt.makeBasis(X.multiplyScalar(e), Y.multiplyScalar(e), Z.multiplyScalar(e)); mt.setPosition(v); spI.setMatrixAt(n++, mt); } });
    spI.instanceMatrix.needsUpdate = true; };

  // ── крона обычного дерева
  const treeG = new THREE.Group(); scene.add(treeG); const ENDS = [];
  { const rr = rnd(9); for (let i = 0; i < 9; i++) { const a = i * 2.4, o = 1.0 + rr() * 1.1, h = 1.2 + rr() * 1.5, p = [Math.sin(a) * o, h, Math.cos(a) * o]; tube([[0, -0.45, 0], [p[0] * 0.35, h * 0.42, p[2] * 0.35], p], 0.085, 'branch', {parent: treeG, n: 8, rs: 6}); ENDS.push(p);
      const q2 = [p[0] * 1.35 + (rr() - 0.5), h * 0.75, p[2] * 1.35]; tube([[p[0] * 0.5, h * 0.55, p[2] * 0.5], [p[0] * 0.95, h * 0.66, p[2] * 0.95], q2], 0.05, 'branch', {parent: treeG, n: 6, rs: 5}); ENDS.push(q2); } }
  const NL = 420, leafGeo = new THREE.OctahedronGeometry(0.27, 0); leafGeo.scale(0.62, 1.15, 0.2);
  const leaf = inst(leafGeo, NL, new THREE.MeshStandardMaterial({color: '#fff', roughness: 1, flatShading: true})); leaf.castShadow = leaf.receiveShadow = true;
  const LF = []; { const rr = rnd(31); for (let i = 0; i < NL; i++) { const e = ENDS[i % ENDS.length], g = () => (rr() + rr() - 1); const a = rr() * 6.28, d = 0.75 + Math.sqrt(rr()) * 2.6; LF.push({p: [e[0] + g() * 0.85, e[1] + 0.15 + g() * 0.75, e[2] + g() * 0.85], g: [Math.sin(a) * d, 0.05 + 0.1 * rr() + 0.22 * cl(1.6 - d), Math.cos(a) * d], r: [rr() * 6, rr() * 6, rr() * 6], ph: rr(), c: rr()}); } }
  const lA = new THREE.Color('#4f9a4c'), lB = new THREE.Color('#8fc65c'), lC = new THREE.Color('#b8864a'), lD = new THREE.Color('#d6a85e');
  const setLeaves = (q, Ht) => { leaf.visible = q.lv > 0.01; if (!leaf.visible) return; LF.forEach((l, i) => { const f = cl(q.fall * 2.1 - l.ph * 1.1), w = sm(cl(q.wilt * 1.8 - l.ph * 0.8)), e = f * f, sw = Math.sin(f * 9 + i) * 0.4 * f * (1 - f) * 2; o3.position.set(lerp(l.p[0], l.g[0], f) + sw, lerp(Ht + l.p[1], l.g[1], e), lerp(l.p[2], l.g[2], f)); const fl = sm(cl(f * 1.6 - 0.6)); o3.rotation.set(lerp(l.r[0] + f * 3, 1.5 + (l.c - 0.5) * 0.7, fl), lerp(l.r[1], 0.3 * l.c, fl), l.r[2]); o3.scale.setScalar(lerp(1.25, 0.85, w) * q.lv * lerp(1, l.g[2] > FZ - 0.2 && q.loc > 0.5 ? 0 : 1, 1)); o3.updateMatrix(); leaf.setMatrixAt(i, o3.matrix); c1.copy(lA).lerp(lB, l.c); c2.copy(lC).lerp(lD, l.c); leaf.setColorAt(i, c1.lerp(c2, w)); }); leaf.instanceMatrix.needsUpdate = true; leaf.instanceColor.needsUpdate = true; };

  // ── вода: капли, дождь, лужи, корни
  const dropG = new THREE.OctahedronGeometry(0.1, 1); dropG.scale(0.8, 1.25, 0.8);
  const dropM = new THREE.MeshStandardMaterial({color: '#3f9fe8', emissive: '#2a7fd0', emissiveIntensity: 0.45, roughness: 0.6, flatShading: true});
  const ND = 90, drops = inst(dropG, ND, dropM), DR = []; { const rr = rnd(4); for (let i = 0; i < ND; i++) DR.push([rr(), rr(), rr(), rr()]); }
  const NJ = 70, jets = inst(dropG, NJ, dropM);
  const NR = 2600, rainM = new THREE.MeshBasicMaterial({color: '#dbe9f5', transparent: true, opacity: 0.42, depthWrite: false}), rain = inst(new THREE.BoxGeometry(0.03, 0.95, 0.03), NR, rainM); rain.renderOrder = 7; const RD = []; { const rr = rnd(8); while (RD.length < NR) { const x = lerp(-22, 22, rr()), z = lerp(-22, 8, rr()); if (z > -9 && Math.hypot(x, z) > 8) continue; RD.push([x, z, rr(), 0.85 + rr() * 0.3]); } }
  const pudM = new THREE.MeshStandardMaterial({color: '#5fb0ea', roughness: 0.35, emissive: '#3f8fd0', emissiveIntensity: 0.25}); const puds = [[-2.4, -0.6, 1.5], [2.7, -0.9, 1.7], [-5.4, -1.6, 1.6], [6.0, -2.4, 1.8], [0.4, -3.2, 1.4], [-1.9, 3.0, 1.2], [2.6, 4.2, 1.3], [-4.6, 5.4, 1.5]].map(([x, z, r], i) => { const g = new THREE.CircleGeometry(r, 18), p = g.attributes.position; for (let k = 1; k < p.count; k++) { const f = 0.8 + 0.3 * vnoise(p.getX(k) * 1.2 + i * 5, p.getY(k) * 1.2, 0); p.setXY(k, p.getX(k) * f, p.getY(k) * f * 0.62); } const m = new THREE.Mesh(g, pudM); m.rotation.x = -Math.PI / 2; m.position.set(x, S(x, z) + 0.13, Math.min(z, 99)); m.receiveShadow = true; (z > FZ - 1 && z > 0 ? front : scene).add(m); return m; });
  // корни вглубь и вширь: лежат на грани разреза
  const deepG = new THREE.Group(), wideG = new THREE.Group(); faceG.add(deepG, wideG); const wideT = [], curves = [];
  for (const [pts, r] of [[[[0, 0.1, FZ - 0.3], [0.05, -1, FZ], [-0.1, -2.6, FZ], [0.25, -4.6, FZ]], 0.17], [[[0, -0.5, FZ], [-0.6, -1.5, FZ], [-0.9, -3.1, FZ]], 0.1], [[[0, -0.8, FZ], [0.7, -1.7, FZ], [1.0, -3.4, FZ]], 0.1], [[[-0.05, -2.2, FZ], [-0.6, -3.4, FZ], [-0.5, -4.6, FZ]], 0.07]]) tube(pts, r, 'rootD', {parent: deepG, n: 20, rs: 7, cast: false});
  const wroot = (pts, r) => { const m = tube(pts, r, 'rootW', {parent: wideG, n: 60, rs: 7, cast: false}); wideT.push(m); return m; };
  for (const s of [-1, 1]) { const P_ = [[0, 0.05, FZ - 0.4], [s * 0.5, -0.2, FZ + 0.02]]; for (let i = 1; i <= 9; i++) P_.push([s * (0.5 + i * 1.5), -0.32 - 0.1 * Math.sin(i * 1.9 + s), FZ + 0.03]); wroot(P_, 0.17); curves.push(new THREE.CatmullRomCurve3(P_.map((p) => new THREE.Vector3(p[0], p[1], p[2] + 0.17))));
    const P2 = [[s * 0.4, -0.2, FZ]]; for (let i = 1; i <= 7; i++) P2.push([s * (0.4 + i * 1.3), -0.62 - 0.12 * Math.sin(i * 2.3), FZ + 0.03]); wroot(P2, 0.11);
    for (let i = 1; i < 6; i++) wroot([[s * (0.8 + i * 1.7), -0.35, FZ + 0.03], [s * (1.2 + i * 1.7), -0.16, FZ + 0.05], [s * (1.7 + i * 1.7), -0.12, FZ + 0.05]], 0.06); }

  // трещина
  const crG = new THREE.Group(); scene.add(crG);
  { const mk = (w, col, z) => { const sh = new THREE.Shape(), n = 12; for (let i = 0; i <= n; i++) { const u = i / n, x = w * Math.sin(u * Math.PI) * (0.75 + 0.5 * hash3(i, 1, 2)) + (i % 2 ? 0.07 : -0.05) * Math.sin(u * 3.14); i ? sh.lineTo(x, u * 4.6) : sh.moveTo(x, 0); } for (let i = n; i >= 0; i--) { const u = i / n; sh.lineTo(-w * Math.sin(u * Math.PI) * (0.75 + 0.5 * hash3(i, 4, 2)) + (i % 2 ? 0.07 : -0.05) * Math.sin(u * 3.14), u * 4.6); } const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshStandardMaterial({color: col, roughness: 1, side: 2})); m.position.z = z; crG.add(m); }; mk(0.34, '#dff0b0', 0); mk(0.24, '#2f6f9c', 0.04); crG.position.set(0, 2.0, 0); }

  // стрелки-лучи солнца
  const rayG = new THREE.Group(); scene.add(rayG); const rayM = new THREE.MeshBasicMaterial({color: '#ffc83d'}); const rays = [5.4, 3.7, 2.0].map((y) => { const g = new THREE.Group(); rayG.add(g); const a = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.5, 8), rayM), b = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.55, 8), rayM); a.position.y = 0.95; b.rotation.x = Math.PI; b.position.y = 0; g.add(a, b); g.rotation.z = 0.95; g.userData.y = y; return g; });

  // поры: губки и щель
  const PO = []; { const rr = rnd(12); for (let j = 0; j < 7; j++) for (let i = -2; i <= 2; i++) { if ((i + j) % 2) continue; PO.push([(i + 0.5) / NP * 6.2832 - 0.02, 2.75 + j * 0.42 + rr() * 0.08]); } }
  const poG = new THREE.Group(); scene.add(poG); const pores = PO.map(([a, y]) => { const g = new THREE.Group(); poG.add(g); const lip = add(new THREE.TorusGeometry(0.1, 0.034, 6, 14), 'lip', 0, 0, 0, {parent: g, cast: false}), hole = add(new THREE.CircleGeometry(0.095, 14), 'pore', 0, 0, 0.012, {parent: g, cast: false}); return {g, a, y, lip, hole}; });
  const airM = new THREE.MeshBasicMaterial({color: '#e8f4ff'}), airI = inst(new THREE.OctahedronGeometry(0.055, 1), 80, airM);

  // родня: целое поле сагуаро
  const famG = (() => { const G = []; const tb = (cen, R, L, n, na) => { const P = [], I = []; for (let j = 0; j <= n; j++) { const s = L * j / n, w = cl((s - (L - R * 1.2)) / (R * 1.2)), r = R * Math.sqrt(Math.max(0, 1 - w * w)), f = cen(s); for (let i = 0; i < na; i++) { const a = i / na * 6.2832, k = r * (i % 2 ? 0.84 : 1.06), ca = Math.cos(a) * k, sa = Math.sin(a) * k; P.push(f.p[0] + f.n[0] * ca + f.b[0] * sa, f.p[1] + f.n[1] * ca + f.b[1] * sa, f.p[2] + f.n[2] * ca + f.b[2] * sa); } } for (let j = 0; j < n; j++) for (let i = 0; i < na; i++) { const a = j * na + i, b = j * na + (i + 1) % na; I.push(a, b, a + na, b, b + na, a + na); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); G.push(g); };
    tb((s) => ({p: [0, s, 0], n: [0, 0, 1], b: [1, 0, 0]}), 0.6, 9.5, 10, 20); for (const A of [[1.5, 4, 1.5, 3.4, 0.36], [-1.6, 5, 1.4, 2.4, 0.34]]) tb((s) => armC(A, s), A[4], A[2] + 0.75 + A[3], 16, 14); return mergeGeometries(G); })();
  const famM = new THREE.MeshStandardMaterial({color: '#62a562', roughness: 1, flatShading: true, side: 2}), NF = 60, fam = inst(famG, NF, famM); fam.castShadow = true; const FM = []; { const rr = rnd(3); let g = 0; while (FM.length < NF && g++ < 900) { const z = -7 - rr() * 50, x = (rr() - 0.5) * (16 - z * 1.25); if (Math.abs(x) < 3.2 - z * 0.03 || FM.some((f) => Math.hypot(f[0] - x, f[1] - z) < 3.6)) continue; FM.push([x, z, 0.55 + rr() * 0.6, rr() * 0.9 - 0.45 + (rr() > 0.5 ? 3.14 : 0), rr()]); } }

  // линейка 12 м
  const rul = new THREE.Group(); scene.add(rul); const rulS = []; for (let i = 0; i < 12; i++) rulS.push(box(0.26, 0.98, 0.12, i % 2 ? 'white' : 'ruleY', 0, i + 0.5, 0, {parent: rul, r: 0.03})); rul.position.set(-3.1, 0, 0.4);

  const D0 = {loc: 0, H: 8, R: 0.62, pl: 0.12, gr: 1, pale: 0, bn: 0, op: 0, cap: 0, rb: 0, bite: 0, sp: 0, arm: 0, tree: 0, wilt: 0, fall: 0, lv: 0, br: 0, vap: 0, rain: 0, pud: 0, wd: 0, rd: 0, rw: 0, suck: 0, crack: 0, jet: 0, ray: 0, pv: 0, po: 0, air: 0, pvap: 0, night: 0, only: 0, ss: 1, fam: 0, rul: 0, wet: 0, lift: 0};
  const animate = (q0) => {
    const q = {...D0, ...q0}, t = q.t ?? 0, H = q.H;
    const cutOn = q.loc > 0.5; front.visible = !cutOn; faceG.visible = cutOn;
    sandM.color.copy(sandM0).lerp(sandWet, q.wet);
    // ствол
    let n = 0; const a0 = q.op, pk = cl(q.pl / 0.1);
    for (let j = 0; j <= NY; j++) { const u = q.cap > 0.5 ? j / NY : 1 - Math.pow(1 - j / NY, 1.25), y = u * H, g = sm(cl((q.gr * 1.25 - u) * 5)) * (q.gr > 0.001 ? 1 : 0);
      for (let i = 0; i <= NA; i++) { let a = i / NA * 6.2832; a = Math.min(6.2832 - a0, Math.max(a0, a)); const r = rad(a, u, y, q); bendP(r * Math.sin(a), y + q.lift, r * Math.cos(a), q.bn, H, v); SP[n] = v.x; SP[n + 1] = v.y; SP[n + 2] = v.z;
        const cs = Math.cos(NP * a), rv = 0.5 + 0.5 * cs; c2.copy(cGv).lerp(cG, lerp(0.75 + 0.25 * hash3(i % NA, j, 1), rv, pk)); c1.copy(cB); if (!pk) c1.multiplyScalar(0.9 + 0.2 * hash3(i % NA, j >> 1, 3)); c1.lerp(c2, g).lerp(cP, q.pale * 0.75);
        if (q.bite > 0) BITES.forEach((b, k) => { const kk = sm(cl(q.bite * 5 - k)), da = Math.atan2(Math.sin(a - b[0]), Math.cos(a - b[0])) * q.R, d = Math.hypot(da, y - b[1]) / b[2]; if (d < 1) c1.lerp(cBt, kk * sm(cl((1 - d) * 14))); });
        SC[n] = c1.r; SC[n + 1] = c1.g; SC[n + 2] = c1.b; n += 3; } }
    skinG.attributes.position.needsUpdate = skinG.attributes.color.needsUpdate = true; skinG.computeVertexNormals();
    const inside = q.op > 0.01; inG.visible = inside; rodG.visible = q.rb > 0.01 && (inside || q.cap > 0.5);
    if (inside) { let m = 0; for (let j = 0; j <= NY; j++) { const u = 1 - Math.pow(1 - j / NY, 1.25), y = u * H; for (const s of [1, -1]) { const a = s * a0, r = rad(a, u, y, q), ri = Math.min(r, q.R * 0.4 * prof(u, 0)); for (const rr of [ri, r]) { bendP(rr * Math.sin(a), y, rr * Math.cos(a), q.bn, H, v); WP[m++] = v.x; WP[m++] = v.y; WP[m++] = v.z; } } } wallG.attributes.position.needsUpdate = true; wallG.computeVertexNormals(); setTube(core, 0, 0, q.R * 0.42, 0, H * 0.955, q.bn, H); }
    if (rodG.visible) rods.forEach((r, i) => { const a = (i + 0.5) / NP * 6.2832, k = sm(cl(q.rb * 1.5 - (((i * 5) % NP) / NP) * 0.5)); r.m.visible = k > 0.02; const top = (q.cap > 0.5 ? H + 0.3 : H * 0.93) * k; setTube(r, q.R * 0.62 * Math.sin(a), q.R * 0.62 * Math.cos(a), 0.05, 0, Math.max(0.05, top), q.bn, H); });
    cap.visible = capC.visible = q.cap > 0.5; if (cap.visible) { const o = NY * (NA + 1) * 3; for (let i = 0; i <= NA; i++) { CP[i * 3] = SP[o + i * 3] * 0.985; CP[i * 3 + 1] = H + 0.004; CP[i * 3 + 2] = SP[o + i * 3 + 2] * 0.985; } CP[(NA + 1) * 3 + 1] = H + 0.004; capG.attributes.position.needsUpdate = true; capG.computeVertexNormals(); capC.position.y = H + 0.03; capC.scale.set(q.R * 0.42, 1, q.R * 0.42); }
    arms.forEach((a, i) => setArm(a, q.only && i ? 0 : sm(cl(q.arm * 1.5 - a.A[5])))); skinM.emissiveIntensity = 0.3 * q.night; setSpines(q);
    // крона
    treeG.visible = q.br > 0.01; treeG.position.y = H + q.lift; treeG.scale.setScalar(Math.max(0.01, q.br)); setLeaves(q, H + q.lift);
    // капли вверх (испарение из кроны/луж) и к порам
    drops.visible = q.vap > 0.01 || q.pvap > 0.01 || q.suck > 0.01;
    if (drops.visible) for (let i = 0; i < ND; i++) { const d = DR[i]; let s = 0;
      if (q.suck > 0.01) { const c = curves[i % 2], u = 1 - ((t * 0.22 + d[0]) % 1); c.getPointAt(cl(u), v); s = u < 0.02 ? 0 : sm(cl(q.suck * 1.4 - d[1] * 0.4)) * 1.0; }
      else if (q.pvap > 0.01) { const p = PO[i % PO.length], u = (t * 0.5 + d[0]) % 1, r = q.R + u * 1.5; v.set(Math.sin(p[0]) * r, p[1] + u * u * 1.1, Math.cos(p[0]) * r); s = Math.sin(u * 3.14) * 0.75 * (i < 60 ? 1 : 0) * q.pvap; }
      else { const u = (t * 0.32 + d[0]) % 1, a = d[1] * 6.28, o = 0.6 + d[2] * 2.2, low = q.vlow ?? 0; v.set(Math.sin(a) * o * (low ? 2.2 : 1), (low ? 0.2 : H + 0.6 + d[3] * 2) + u * 3.4, low ? Math.min(0.6, Math.cos(a) * o - 1.4) : Math.cos(a) * o); s = Math.sin(u * 3.14) * q.vap * 1.5; }
      o3.rotation.set(0, 0, 0); o3.position.copy(v); o3.scale.setScalar(Math.max(1e-4, s)); o3.updateMatrix(); drops.setMatrixAt(i, o3.matrix); }
    drops.instanceMatrix.needsUpdate = true;
    jets.visible = q.jet > 0.01; if (jets.visible) { for (let i = 0; i < NJ; i++) { const d = DR[i], u = (t * 0.9 + d[0]) % 1, a = (d[1] - 0.5) * 1.7, sp = 2.2 + d[2] * 2.2; o3.position.set(Math.sin(a) * (q.R + sp * u), 2.6 + d[3] * 3.4 + 1.6 * u - 4.9 * u * u, Math.cos(a) * (q.R + sp * u)); const s = o3.position.y < 0.1 ? 1e-4 : q.jet * 1.5 * sm(cl(u * 8)); o3.scale.setScalar(Math.max(1e-4, s)); o3.updateMatrix(); jets.setMatrixAt(i, o3.matrix); } jets.instanceMatrix.needsUpdate = true; }
    rain.count = Math.floor(NR * cl(q.rain)); rain.visible = rain.count > 0; for (let i = 0; i < rain.count; i++) { const d = RD[i], y = 19 * (1 - ((t * 9 * d[3] / 19 + d[2]) % 1)); mt.makeTranslation(d[0], y, d[1]); rain.setMatrixAt(i, mt); } rain.instanceMatrix.needsUpdate = true;
    puds.forEach((m, i) => { const k = sm(cl(q.pud * 1.4 - (i % 3) * 0.2)); m.visible = k > 0.02; m.scale.setScalar(Math.max(0.01, k)); });
    wetB.visible = q.wd > 0.01; wetB.scale.set(60, Math.max(0.01, q.wd), 1); wetB.position.y = -q.wd / 2 - 0.02;
    deepG.visible = q.rd > 0.01; deepG.scale.set(1, Math.max(0.01, q.rd), 1); wideG.visible = q.rw > 0.01; wideT.forEach((m) => { m.visible = true; }); const ex = 0.6 + q.rw * 15; if (q.rw < 0.995) { wideG.scale.set(Math.max(0.02, q.rw), 1, 1); } else wideG.scale.set(1, 1, 1); void ex;
    crG.visible = q.crack > 0.01; crG.scale.set(q.crack, 0.5 + 0.5 * q.crack, 1); crG.position.z = q.R * 1.0 + 0.03; crG.position.y = 4.2 - 2.2 * (0.5 + 0.5 * q.crack);
    rayG.visible = q.ray > 0.02; rays.forEach((g, i) => { const k = sm(cl(q.ray * 1.8 - i * 0.4)), w = 0.18 * Math.sin(t * 3 + i); g.visible = k > 0.02; g.scale.setScalar(Math.max(0.01, k)); g.position.set(-0.95 - w * 0.81, g.userData.y + w * 0.58, 0.5); });
    poG.visible = q.pv > 0.01; if (poG.visible) pores.forEach((p) => { const r = rad(p.a, p.y / H, p.y, q); p.g.position.set(Math.sin(p.a) * (r + 0.02), p.y, Math.cos(p.a) * (r + 0.02)); p.g.rotation.y = p.a; const o = 0.12 + 0.88 * q.po; p.g.scale.set(0.55 + 0.45 * q.po, 1.15, 1); p.lip.scale.x = o * 0.75 + 0.2; p.hole.scale.x = o * 0.75 + 0.05; });
    airI.visible = q.air > 0.01; if (airI.visible) { for (let i = 0; i < 80; i++) { const d = DR[i], p = PO[i % PO.length], u = (t * 0.4 + d[0]) % 1, r = q.R + (1 - u) * 1.9; o3.position.set(Math.sin(p[0] + (d[1] - 0.5) * 0.5 * (1 - u)) * r, p[1] + (d[2] - 0.5) * 1.6 * (1 - u), Math.cos(p[0]) * r); o3.scale.setScalar(Math.max(1e-4, Math.sin(cl(u * 1.02) * 3.14) * q.air)); o3.updateMatrix(); airI.setMatrixAt(i, o3.matrix); } airI.instanceMatrix.needsUpdate = true; }
    star.visible = moon.visible = q.night > 0.01; starM.opacity = q.night; moon.material.opacity = q.night; clouds.visible = q.night < 0.98; clouds.position.y = 70 * q.night;
    fam.visible = q.fam > 0.01; if (fam.visible) { FM.forEach((f, i) => { const k = sm(cl(q.fam * 1.7 - f[4] * 0.7)) * f[2]; o3.rotation.set(0, f[3], 0); o3.position.set(f[0], S(f[0], f[1]) - 0.2, f[1]); o3.scale.set(Math.max(1e-3, k), Math.max(1e-3, k), Math.max(1e-3, k)); o3.updateMatrix(); fam.setMatrixAt(i, o3.matrix); }); fam.instanceMatrix.needsUpdate = true; }
    rul.visible = q.rul > 0.01; rulS.forEach((m, i) => { m.visible = q.rul * 12 > i + 0.2; });
  };
  animate({t: 0});
  return {animate, wins: K.wins, lamps: K.lamps};
}
