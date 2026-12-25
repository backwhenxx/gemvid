// @ts-nocheck
// Мир «Ёлка» (26.12, «ШТА?!», Ф6 — быт с выгодой). Места (loc), все в одном начале координат:
// 0 — комната: живая ёлка в подставке с водой (x=0), сухая на крестовине (x=24), искусственная (art, x=-14). 1 ед. = 10 см.
// 1 — макро: половина ствола срезом к зрителю над стеклянным баком, 1 ед. = 1 см (трубочки, смола, пила). 2 — двор: огонь на двух ёлках. 3 — спил лицом к зрителю.
// q: wilt, fall (хвоя сухой), sap (вода внутри ёлки), vap, drunk 0..4 (бутылки), art | ty, lvl, tank, fill, air, flow, resin, resB, line, saw, drop, sug, no | ig, fire1, char, fire2 | drink, shave
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, hash3, house} from '../kit';

export const NEAR = 1;
const cl = (v) => Math.min(1, Math.max(0, v));
const DS = THREE.DoubleSide;
const BX = 24, AX = -14;
export const T = {
  bowl: [0.6, 2, 2.4], cross: [24, 1, 2], dryTop: [27, 9, 3], cutA: [0, 1.6, 1], needles: [2.5, 11, 4], bottle: [4.6, 3, 9], art: [-14, 12, 4], live: [0, 13, 4],
  tubes: [3.4, 14, 0.4], tubesL: [-3.4, 16, 0.4], resin: [-2, 13.6, 0], resinW: [1.5, 1.2, 0], slice: [3, 15, 0.4], lvl: [7, -3, 6], sugar: [-4.4, -6.6, 13], pills: [4.4, -6.6, 13],
  dry: [-5.8, 9, 3], wet: [5.8, 9, 3], ring: [4.3, 4.3, 2], heart: [0, 0, 2],
};
export const CAMS = {
  s2: {pos: [6, 20, 50], look: [0, 10, 0], fov: 42}, s3: {pos: [2, 17, 40], look: [0, 12, 0], fov: 42},
  a0: {pos: [-6, 12, 44], look: [0, 7, 0], fov: 42}, a1: {pos: [4, 9, 36], look: [0, 7, 0], fov: 42},
  b0: {pos: [30, 11, 42], look: [24, 7, 0], fov: 42}, b1: {pos: [24, 10, 39], look: [24, 7.6, 0], fov: 42},
  cutA: {pos: [5, 6, 20], look: [0, 1.5, 0], fov: 42}, cutB: {pos: [2, 4, 15], look: [0, 1.2, 0], fov: 42},
  bo0: {pos: [2, 10, 44], look: [0, 5, 2], fov: 42}, bo1: {pos: [-2, 9, 39], look: [0, 4.4, 2], fov: 42},
  v0: {pos: [-3, 10, 43], look: [0, 8, 0], fov: 42}, v1: {pos: [3, 11, 38], look: [0, 8.4, 0], fov: 42},
  m0: {pos: [3, 9, 52], look: [0, 2, 0], fov: 42}, m1: {pos: [-2, 7, 42], look: [0, 3, 0], fov: 42},
  r0: {pos: [-4, 14, 50], look: [0, 8, 0], fov: 42}, r1: {pos: [2, 11, 36], look: [0, 11, 0], fov: 42},
  w0: {pos: [2, 8, 50], look: [0, 0, 0], fov: 42}, w1: {pos: [0, 7, 47], look: [0, 0, 0], fov: 42},
  s0: {pos: [-12, 40, 42], look: [0, 11.5, 0], fov: 42}, s1: {pos: [-8, 35, 37], look: [0, 12, 0], fov: 42},
  d0: {pos: [5, 5, 46], look: [0, -2.5, 0], fov: 42}, d1: {pos: [-4, 3, 42], look: [0, -2.5, 0], fov: 42},
  f0: {pos: [-2, 9, 56], look: [0, 5, 0], fov: 42}, f1: {pos: [2, 8, 50], look: [0, 5.4, 0], fov: 42},
  k0: {pos: [-4, 12, 66], look: [-7, 8.6, 0], fov: 42}, k1: {pos: [-8, 11, 61], look: [-7, 8.6, 0], fov: 42},
  cover: {pos: [4, 9, 38], look: [0, 9.6, 0], fov: 42},
};
export const ORBITS = {
  hook: {c: [0, 8.4, 0], r: [50, 41], h: [9, 3], a: [-55, 0], fov: 42},
  mid: {c: [0, 8, 0], r: [46, 39], h: [2, 6], a: [50, -12], fov: 42},
  weeks: {c: [0, 7.6, 0], r: [44, 40], h: [8, 3], a: [-45, 15], fov: 42},
  fin: {c: [0, 8.4, 0], r: [41, 50], h: [3, 9], a: [35, -55], fov: 42},
};
const softTex = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.5, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };
// веточка-лапа: длина 1 вдоль +z, боковые побеги плоским веером
const sprayGeo = () => { const P = []; const v = (a) => P.push(...a);
  const leaf = (o, a, L, w) => { const dx = Math.sin(a), dz = Math.cos(a), A = [o[0], o[1], o[2]], B = [o[0] + dx * L, o[1] - 0.05 * L, o[2] + dz * L], m = [o[0] + dx * L * 0.4, o[1], o[2] + dz * L * 0.4];
    const l = [m[0] - dz * w, m[1], m[2] + dx * w], r = [m[0] + dz * w, m[1], m[2] - dx * w], u = [m[0], m[1] + w * 0.75, m[2]], d = [m[0], m[1] - w * 0.75, m[2]];
    for (const [p, q] of [[l, u], [u, r], [r, d], [d, l]]) { v(A); v(p); v(q); v(B); v(q); v(p); } };
  leaf([0, 0, 0], 0, 1, 0.1);
  [[0.12, 0.44], [0.34, 0.42], [0.55, 0.33], [0.74, 0.22]].forEach(([s, L]) => { for (const k of [-1, 1]) leaf([0, 0, s], k * 0.85, L, 0.075); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; };

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 130; scene.fog.far = 420; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -46; c.right = 46; c.top = 46; c.bottom = -46; c.far = 160; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, {plank: '#b9875a', plankB: '#ad7a4f', wallA: '#7f9c93', wallB: '#769289', wains: '#efe3cd', frame: '#f4ead8', nightP: '#2b4570', sapW: '#f0d6a2', heart: '#d3a273', barkA: '#7a5640', barkB: '#6a4a37', amber: '#e8971c', bowl: '#cfe3ea', green: '#2f6b4f', gift1: '#c8402e', gift2: '#e6b33c', gift3: '#3f7fb0', bow: '#fbf0d8', rug: '#a8433a', rugB: '#e8cf9c', sofa: '#4f6f8f', saw: '#d5dbe0', handle: '#e07a2a', tableT: '#a8744a'});
  const {add, box, cyl, blob, cloud} = K;
  const L = [0, 1, 2, 3].map(() => { const g = new THREE.Group(); scene.add(g); return g; });
  const tex = softTex(), spray = sprayGeo(), M4 = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), XA = new THREE.Vector3(1, 0, 0), YA = new THREE.Vector3(0, 1, 0);
  const basic = (color, o = {}) => new THREE.MeshBasicMaterial({color, ...o});

  // ── ёлка: лапы одной InstancedMesh, цвет и провисание меняет wilt
  const makeTree = (parent, x, o = {}) => {
    const s = o.s ?? 1, g = new THREE.Group(); g.position.set(x, o.y ?? 0, o.z ?? 0); g.scale.setScalar(s); parent.add(g);
    const r = rnd(o.seed ?? 5), B = [], tiers = o.art ? 9 : 12;
    for (let i = 0; i < tiers; i++) { const u = i / (tiers - 1), n = Math.round(lerp(o.art ? 13 : 16, 5, u)), R = lerp(6.3, 1.5, Math.pow(u, 0.92)) * (o.art ? 0.9 : 1);
      for (let j = 0; j < n; j++) B.push({y: lerp(5, 18.4, u) + (o.art ? 0 : (r() - 0.5) * 0.7), a: ((j + (i % 2) * 0.5) / n) * Math.PI * 2 + (o.art ? 0 : (r() - 0.5) * 0.25), l: R * (o.art ? 1 : 0.88 + r() * 0.24), d: lerp(0.32, -0.45, u) + (o.art ? 0 : (r() - 0.5) * 0.14), c: 0.82 + r() * 0.36, u}); }
    const mat = new THREE.MeshStandardMaterial({color: '#fff', flatShading: true, roughness: 1, side: DS}), im = new THREE.InstancedMesh(spray, mat, B.length); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im);
    B.forEach((b, i) => im.setColorAt(i, new THREE.Color(b.c, b.c, b.c * 0.96)));
    const core = add(new THREE.ConeGeometry(2.6, 14, 9), 'x', 0, 11.4, 0, {parent: g, material: new THREE.MeshStandardMaterial({color: '#1f5a44', flatShading: true, roughness: 1})});
    const tr = cyl(0.3, 0.95, 18, o.art ? 'metal' : 'trunk', 0, 10.4, 0, {parent: g, seg: 9});
    const top = cyl(0.05, 0.3, 2, 'leafDark', 0, 19.4, 0, {parent: g, seg: 6});
    const balls = [];
    if (o.deco) { const cols = ['#d0392b', '#e9b838', '#f4ead8', '#3f86c4'];
      B.forEach((b, i) => { if (i % 5 === 2 && b.u < 0.93) { const m = add(new THREE.SphereGeometry(0.52 - 0.14 * b.u, 14, 10), 'x', 0, 0, 0, {parent: g, material: new THREE.MeshStandardMaterial({color: cols[balls.length % 4], roughness: 0.25, metalness: 0.15})}); balls.push([m, b]); } });
      const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, q = i % 2 ? 0.55 : 1.3; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } st.closePath();
      const sm_ = add(new THREE.ExtrudeGeometry(st, {depth: 0.35, bevelEnabled: false}), 'x', 0, 21.1, -0.17, {parent: g, material: new THREE.MeshStandardMaterial({color: '#ffd257', emissive: '#ffb52e', emissiveIntensity: 0.55, roughness: 0.4})}); balls.star = sm_; }
    let bulbs; if (o.deco) { const n = 54; bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 8, 6), basic('#ffe29a'), n); bulbs.frustumCulled = false; g.add(bulbs);
      for (let i = 0; i < n; i++) { const u = i / n, R = lerp(5.7, 1.2, Math.pow(u, 0.92)), a = u * Math.PI * 2 * 6.5; bulbs.setMatrixAt(i, M4.makeTranslation(Math.sin(a) * R, lerp(4.6, 18.4, u) - 0.25, Math.cos(a) * R)); } }
    const cG = new THREE.Color('#3f9563'), cD = new THREE.Color('#b58a45'), cB = new THREE.Color('#2c2623'), c = new THREE.Color(); if (o.art) cG.set('#3fa08e');
    let last = '';
    const set = (w = 0, ch = 0) => { const key = w.toFixed(4) + ch.toFixed(4); if (key === last) return; last = key;
      c.copy(cG).lerp(cD, sm(w)).lerp(cB, sm(ch)); mat.color.copy(c); core.material.color.set('#1f5a44').lerp(cD, 0.7 * w).lerp(cB, ch); core.scale.set(1 - 0.75 * Math.max(w * 0.8, ch), 1, 1 - 0.75 * Math.max(w * 0.8, ch));
      const thin = 1 - 0.42 * w - 0.35 * ch;
      B.forEach((b, i) => { const dr = b.d + 0.34 * w * (1 - 0.4 * b.u) + 0.1 * ch; Q1.setFromAxisAngle(YA, b.a); Q2.setFromAxisAngle(XA, dr); Q1.multiply(Q2); im.setMatrixAt(i, M4.compose(V1.set(0, b.y, 0), Q1, V2.set(b.l * thin, b.l * thin, b.l * (1 - 0.06 * w)))); });
      im.instanceMatrix.needsUpdate = true;
      balls.forEach(([m, b]) => { const dr = b.d + 0.34 * w * (1 - 0.4 * b.u), q = b.l * 0.93; m.position.set(Math.sin(b.a) * q * Math.cos(dr), b.y - Math.sin(dr) * q - 0.6, Math.cos(b.a) * q * Math.cos(dr)); }); };
    set(0, 0);
    return {g, set, bulbs, tr};
  };
  const crossStand = (p, x, z = 0, y = 0, s = 1) => { for (const k of [0, 1]) { const m = box(8 * s, 0.8 * s, 1.2 * s, k ? 'wood' : 'woodDark', x, y + 0.45 * s + k * 0.82 * s, z, {parent: p, r: 0.06}); m.rotation.y = k * Math.PI / 2 + 0.5; } cyl(1.3 * s, 1.4 * s, 1.3 * s, 'woodDark', x, y + 2.3 * s, z, {parent: p, seg: 8}); };

  // ── комната: пол, стена с окнами, полки
  const flakes = [];
  const wall = (p, z, y0, wx) => {
    for (let i = -18; i <= 18; i++) box(6, 74, 1, i % 2 ? 'wallA' : 'wallB', i * 6, y0 + 37, z - 0.5, {parent: p, r: 0.03, cast: false});
    box(220, 8, 0.7, 'wains', 0, y0 + 4, z + 0.35, {parent: p, r: 0.05}); box(220, 0.8, 1.3, 'frame', 0, y0 + 8.3, z + 0.6, {parent: p, r: 0.1}); box(220, 1.2, 1.2, 'frame', 0, y0 + 0.6, z + 0.9, {parent: p, r: 0.1});
    for (let i = -27; i <= 27; i++) box(0.25, 6, 0.2, 'frame', i * 4, y0 + 4.4, z + 0.85, {parent: p, r: 0.05, cast: false});
    for (const x of wx) { box(13.4, 17.4, 1, 'frame', x, y0 + 19, z + 0.5, {parent: p, r: 0.1});
      add(new THREE.PlaneGeometry(11.4, 15.4), 'x', x, y0 + 19, z + 1.05, {parent: p, cast: false, recv: false, material: basic('#2f4c7c')});
      const sn = new THREE.Shape(); sn.moveTo(-5.7, -7.7); sn.lineTo(5.7, -7.7); sn.lineTo(5.7, -4.2); sn.quadraticCurveTo(2, -2.6, -1, -4); sn.quadraticCurveTo(-4, -5, -5.7, -3.6); sn.closePath();
      add(new THREE.ShapeGeometry(sn, 10), 'x', x, y0 + 19, z + 1.15, {parent: p, cast: false, recv: false, material: basic('#b9cbe6')});
      for (const [dx, h] of [[-3.4, 5], [3.1, 6.4], [0.2, 3.6]]) for (let k = 0; k < 3; k++) { const m = add(new THREE.CircleGeometry(h * (0.34 - 0.07 * k), 3, Math.PI / 2), 'x', x + dx, y0 + 15.6 + h * (0.05 + 0.23 * k), z + 1.2 + k * 0.02, {parent: p, cast: false, recv: false, material: basic('#1d3a4c')}); m.scale.y = 1.2; }
      add(new THREE.CircleGeometry(1.1, 20), 'x', x + 2.8, y0 + 24.2, z + 1.15, {parent: p, cast: false, recv: false, material: basic('#f6edd0')});
      for (let i = 0; i < 14; i++) { const m = add(new THREE.CircleGeometry(0.16, 8), 'x', x, 0, z + 1.32, {parent: p, cast: false, recv: false, material: basic('#e8f0fb')}); flakes.push([m, x - 5.2 + 10.4 * hash3(i, x, 1), hash3(i, x, 2), y0]); }
      box(0.5, 15.4, 0.5, 'frame', x, y0 + 19, z + 1.6, {parent: p, r: 0.05}); box(11.4, 0.5, 0.5, 'frame', x, y0 + 21, z + 1.62, {parent: p, r: 0.05}); box(14.6, 0.8, 2.6, 'frame', x, y0 + 10.4, z + 1.5, {parent: p, r: 0.15});
      for (const s of [-1, 1]) { const m = box(3, 21, 0.9, 'gift1', x + s * 8, y0 + 18.4, z + 1.7, {parent: p, r: 0.35}); m.rotation.z = s * 0.03; } box(21, 0.5, 0.5, 'woodDark', x, y0 + 29.2, z + 1.9, {parent: p, r: 0.1}); }
    // гирлянда по стене
    for (let x = -100; x < 100; x += 3) { const u = ((x % 24) + 24) % 24 / 24, y = y0 + 33 - 12 * u * (1 - u); add(new THREE.SphereGeometry(0.34, 8, 6), 'x', x, y, z + 1.8, {parent: p, cast: false, recv: false, material: x % 2 ? bA : bB}); }
  };
  const bA = basic('#ffd98a'), bB = basic('#ff9a62');
  const floor = (p, y, x0 = -110, x1 = 110) => { for (let x = x0, i = 0; x < x1; x += 5, i++) box(4.94, 1, 150, i % 2 ? 'plank' : 'plankB', x, y - 0.5, 40, {parent: p, r: 0.04, cast: false}); };
  floor(L[0], 0); wall(L[0], -13, 0, [-31, 12, 44]);
  { const p = L[0];
    for (const [x, rr] of [[0, 10], [BX, 9]]) { const m = cyl(rr, rr, 0.25, 'rug', x, 0.14, 1, {parent: p, seg: 40}); cyl(rr - 1.4, rr - 1.4, 0.2, 'rugB', x, 0.28, 1, {parent: p, seg: 40}); cyl(rr - 2.2, rr - 2.2, 0.2, 'rug', x, 0.42, 1, {parent: p, seg: 40}); }
    // комод с часами и мандаринами, полка, картина
    box(17, 8, 5, 'woodDark', -9.5, 4.6, -9.4, {parent: p, r: 0.15}); for (const x of [-14, -5]) for (const y of [2.8, 6.2]) { box(7.6, 2.8, 0.4, 'wood', x, y, -6.8, {parent: p, r: 0.1}); add(new THREE.SphereGeometry(0.3, 8, 6), 'gift2', x, y, -6.4, {parent: p}); }
    cyl(1.9, 1.3, 1.2, 'frame', -13, 9.2, -9, {parent: p, seg: 14}); for (const [dx, dy, dz] of [[-0.8, 0, 0.4], [0.7, 0, 0.5], [0, 0, -0.6], [0, 0.8, 0.1]]) add(new THREE.SphereGeometry(0.72, 10, 8), 'handle', -13 + dx, 10 + dy, -9 + dz, {parent: p});
    box(3.6, 5, 1.6, 'wood', -6, 11.1, -9.4, {parent: p, r: 0.3}); cyl(1.35, 1.35, 0.2, 'frame', -6, 11.7, -8.5, {parent: p, seg: 24, rot: [Math.PI / 2, 0, 0]}); box(0.14, 1.0, 0.1, 'dark', -6, 12.1, -8.3, {parent: p, r: 0.02}); { const m = box(0.14, 0.8, 0.1, 'dark', -5.7, 11.7, -8.28, {parent: p, r: 0.02}); m.rotation.z = -1.5; }
    box(10, 8, 0.6, 'wood', -11, 22, -12, {parent: p, r: 0.1}); box(8.6, 6.6, 0.3, 'rugB', -11, 22, -11.7, {parent: p, r: 0.05}); add(new THREE.CircleGeometry(2.4, 3, Math.PI / 2), 'x', -12, 21.4, -11.45, {parent: p, material: basic('#4a8a72')}); add(new THREE.CircleGeometry(1.7, 3, Math.PI / 2), 'x', -8.8, 21, -11.43, {parent: p, material: basic('#3f7a66')});
    // кресло
    { const g = new THREE.Group(); g.position.set(12, 0, -4); g.rotation.y = -0.5; p.add(g); box(9, 2.6, 7, 'sofa', 0, 2.8, 0, {parent: g, r: 0.6}); box(9, 8, 2.2, 'sofa', 0, 6.4, -3, {parent: g, r: 0.7}); for (const s of [-1, 1]) box(1.8, 4.6, 7, 'sofa', s * 4.6, 3.6, 0, {parent: g, r: 0.6}); box(3.6, 3.4, 1.2, 'gift2', 0.6, 5.6, -1.2, {parent: g, r: 0.45, rot: [-0.25, 0, 0.2]}); }
    // торшер
    cyl(0.2, 0.2, 15, 'dark', 17.5, 7.5, -8, {parent: p}); cyl(1.6, 2.8, 3.6, 'lamp', 17.5, 16, -8, {parent: p, seg: 14, cast: false, mat: {emissive: 1, win: 1, ei: 0.55}}); cyl(2, 2.2, 0.5, 'dark', 17.5, 0.3, -8, {parent: p, seg: 14});
    const gift = (x, z, w, h, col, ry) => { const g = new THREE.Group(); g.position.set(x, 0.55, z); g.rotation.y = ry; p.add(g); box(w, h, w, col, 0, h / 2, 0, {parent: g, r: 0.08}); box(w + 0.08, h + 0.08, w * 0.18, 'bow', 0, h / 2, 0, {parent: g, r: 0.02}); box(w * 0.18, h + 0.1, w + 0.1, 'bow', 0, h / 2, 0, {parent: g, r: 0.02});
      for (const s of [-1, 1]) add(new THREE.TorusGeometry(w * 0.16, w * 0.05, 6, 12), 'bow', s * w * 0.15, h + w * 0.13, 0, {parent: g, rot: [0, 0.4 * s, 0]}); };
    gift(-5.4, 3.6, 3.2, 2.4, 'gift1', 0.3); gift(-7.4, -0.6, 2.6, 3.6, 'gift3', -0.2); gift(5.8, -1, 3.4, 3, 'gift2', 0.5);
    gift(BX + 6, 2.6, 3, 2.2, 'gift3', 0.4);
    const pl = new THREE.PointLight('#ffb066', 260, 60, 1.6); pl.position.set(-14, 20, 14); p.add(pl);
  }
  const A = makeTree(L[0], 0, {deco: 1, seed: 5}), Bt = makeTree(L[0], BX, {deco: 1, seed: 9}), Art = makeTree(L[0], AX, {art: 1, seed: 3, s: 0.86});
  crossStand(L[0], BX, 0, 0.5, 0.9);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.3; const m = cyl(0.18, 0.18, 6, 'metal', Math.sin(a) * 2.2, 1.4, Math.cos(a) * 2.2, {parent: Art.g}); m.rotation.set(Math.cos(a) * 1.1, 0, -Math.sin(a) * 1.1); }
  // подставка живой: стеклянная чаша с водой, зелёное кольцо и лапы
  const glassM = new THREE.MeshStandardMaterial({color: '#cfe6f0', transparent: true, opacity: 0.1, depthWrite: false, roughness: 0.2, side: DS});
  const waterM = new THREE.MeshStandardMaterial({color: '#2f8fd8', transparent: true, opacity: 0.85, depthWrite: false, roughness: 0.2, emissive: '#1d6fa8', emissiveIntensity: 0.25});
  { const p = L[0]; const w = cyl(2.3, 2.1, 2.1, 'x', 0, 1.7, 0, {parent: p, seg: 20, material: waterM, cast: false, ro: 3}); const gl = cyl(2.55, 2.35, 2.9, 'x', 0, 2.05, 0, {parent: p, seg: 20, open: true, material: glassM, cast: false, ro: 4});
    add(new THREE.TorusGeometry(2.55, 0.18, 8, 26), 'green', 0, 3.5, 0, {parent: p, rot: [Math.PI / 2, 0, 0]}); cyl(2.6, 2.7, 0.35, 'green', 0, 0.6, 0, {parent: p, seg: 20});
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.6; K.tube([[Math.sin(a) * 2.6, 3.5, Math.cos(a) * 2.6], [Math.sin(a) * 3.5, 2.4, Math.cos(a) * 3.5], [Math.sin(a) * 4.2, 0.6, Math.cos(a) * 4.2]], 0.24, 'green', {parent: p, n: 12}); } }
  // хвоя сухой ёлки: падает и лежит кучей
  const nGeo = new THREE.OctahedronGeometry(1, 0); nGeo.scale(0.07, 0.07, 0.42);
  const fallN = new THREE.InstancedMesh(nGeo, new THREE.MeshStandardMaterial({color: '#a97f3c', flatShading: true}), 46), pileN = new THREE.InstancedMesh(nGeo, new THREE.MeshStandardMaterial({color: '#a07838', flatShading: true}), 420);
  for (const m of [fallN, pileN]) { m.frustumCulled = false; L[0].add(m); }
  // вода внутри живой ёлки (поверх всего) и пар с хвои
  const sapG = new THREE.Group(); L[0].add(sapG); const sapM = basic('#38b6ff', {transparent: true, opacity: 0.92, depthTest: false, depthWrite: false});
  const sapT = add((() => { const g = new THREE.CylinderGeometry(0.12, 0.42, 1, 10); g.translate(0, 0.5, 0); return g; })(), 'x', 0, 1.2, 0, {parent: sapG, material: sapM, cast: false, ro: 20});
  const sapB = []; for (let i = 0; i < 16; i++) { const y = 5.2 + i * 0.8, u = i / 15, s = i % 2 ? 1 : -1, len = lerp(5.4, 1.4, u), dy = -lerp(1.5, -0.7, u); const g = add((() => { const g = new THREE.CylinderGeometry(0.05, 0.17, 1, 7); g.translate(0, 0.5, 0); return g; })(), 'x', 0, y, 0, {parent: sapG, material: sapM, cast: false, ro: 20}); g.quaternion.setFromUnitVectors(YA, new THREE.Vector3(s * len, dy, 1.5 * Math.cos(i * 2)).normalize()); sapB.push([g, y, Math.hypot(len, dy)]); }
  const dotM = basic('#e4f7ff', {transparent: true, depthTest: false, depthWrite: false}), sapD = []; for (let i = 0; i < 7; i++) sapD.push(add(new THREE.SphereGeometry(0.27, 10, 8), 'x', 0, 0, 0, {parent: sapG, material: dotM, cast: false, ro: 21}));
  const puff = (parent, n, color) => { const Ls = []; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: tex, color, transparent: true, opacity: 0, depthWrite: false})); s.renderOrder = 22; parent.add(s); Ls.push(s); } return Ls; };
  const vap = puff(L[0], 26, '#d8f0ff');
  // четыре литровые бутылки
  const bot = []; for (let i = 0; i < 4; i++) { const x = -4.2 + i * 2.8, p = L[0], z = 9; const w = add((() => { const g = new THREE.CylinderGeometry(0.98, 0.98, 1, 14); g.translate(0, 0.5, 0); return g; })(), 'x', x, 0.12, z, {parent: p, material: new THREE.MeshStandardMaterial({color: '#3f9fe0', roughness: 0.3, emissive: '#1d6fa8', emissiveIntensity: 0.3}), cast: false});
    const gs = [cyl(1.1, 1.1, 3.4, 'x', x, 1.75, z, {parent: p, seg: 14, material: glassM, cast: false, ro: 5}), cyl(0.42, 1.1, 0.9, 'x', x, 3.9, z, {parent: p, seg: 14, material: glassM, cast: false, ro: 5, open: true}), cyl(0.46, 0.46, 0.7, 'gift3', x, 4.65, z, {parent: p, seg: 12})]; bot.push([w, gs]); }

  // ── макро: стол, бак, половина ствола
  { const p = L[1]; wall(p, -36, -11, [-15, 15]); box(120, 2, 60, 'tableT', 0, -10.05, 0, {parent: p, r: 0.2}); for (let i = -11; i <= 11; i++) box(0.14, 0.1, 60, 'woodDark', i * 5, -9.05, 0, {parent: p, r: 0.02, cast: false});
    // еловые лапы с шарами на столе — нижняя треть не пустая
    const br = new THREE.InstancedMesh(spray, new THREE.MeshStandardMaterial({color: '#3f9563', flatShading: true, roughness: 1, side: DS}), 10); br.castShadow = true; p.add(br); br.frustumCulled = false;
    [[-14, 8, 0.6, 9], [-15, 10, 1.4, 8], [-13, 5, 2.4, 7], [14, 7, -0.7, 9], [15, 10, -1.5, 8], [13, 4, -2.3, 7], [-9, 21, 1.9, 7], [9, 21, -1.9, 7], [-11, 20, 0.9, 6], [11, 20, -0.9, 6]].forEach(([x, z, a, l], i) => { Q1.setFromAxisAngle(YA, a); br.setMatrixAt(i, M4.compose(V1.set(x, -8.2, z), Q1, V2.set(l, l, l))); });
    for (const [x, z, c] of [[-12.5, 12, '#d0392b'], [13, 12, '#e9b838'], [10.5, 23, '#d0392b'], [-10.5, 23, '#3f86c4']]) add(new THREE.SphereGeometry(1.5, 18, 12), 'x', x, -7.5, z, {parent: p, material: new THREE.MeshStandardMaterial({color: c, roughness: 0.25, metalness: 0.15})});
    // линейка, шишки и стружка на столе
    box(19, 0.35, 2.8, 'gift2', 0, -8.8, 17.8, {parent: p, r: 0.08, rot: [0, 0.05, 0]}); for (let i = 0; i <= 18; i++) box(0.13, 0.06, i % 5 ? 0.8 : 1.4, 'dark', -9 + i, -8.58, 17 + (i % 5 ? 0 : 0.3) - (-9 + i) * 0.05, {parent: p, r: 0.01, cast: false});
    for (const [x, z, a] of [[-3.4, 22, 0.5], [2.6, 22.6, -0.8]]) { const g = new THREE.Group(); g.position.set(x, -8, z); g.rotation.set(0, a, Math.PI / 2); p.add(g); for (let i = 0; i < 6; i++) add(new THREE.ConeGeometry(1.15 - Math.abs(i - 1.6) * 0.2, 0.95, 8), i % 2 ? 'woodDark' : 'wood', 0, -1.6 + i * 0.6, 0, {parent: g}); }
    const pl = new THREE.PointLight('#ffd9ae', 170, 90, 1.5); pl.position.set(-20, 26, 28); p.add(pl); }
  const R = 5, TR = new THREE.Group(); L[1].add(TR);
  const halfCyl = (h) => { const g = new THREE.CylinderGeometry(R, R, h, 22, 4, true, Math.PI / 2, Math.PI), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), an = Math.atan2(x, z), k = Math.abs(z) < 0.01 ? 1 : 1 + 0.05 * Math.sin(an * 17) + 0.02 * Math.sin(an * 31); a.setXYZ(i, x * k, a.getY(i), z * k); } g.computeVertexNormals(); return g; };
  const piece = (y0, y1) => { const g = new THREE.Group(), h = y1 - y0, y = (y0 + y1) / 2; TR.add(g); add(halfCyl(h), 'barkA', 0, y, 0, {parent: g, mat: {side: DS}});
    const st = (x0, x1, role) => { for (const s of [-1, 1]) add(new THREE.PlaneGeometry(x1 - x0, h), role, s * (x0 + x1) / 2, y, 0, {parent: g, cast: false, mat: {smooth: true}}); };
    st(4.5, 5, 'barkB'); st(2.2, 4.5, 'sapW'); st(0, 2.2, 'heart'); for (const x of [0.5, 1.1, 1.7]) for (const s of [-1, 1]) add(new THREE.PlaneGeometry(0.09, h), 'x', s * x, y, 0.04, {parent: g, cast: false, material: basic('#a8703f')});
    for (const [yy, rx] of [[y0, Math.PI / 2], [y1, -Math.PI / 2]]) { for (const [r0, r1, c] of [[4.5, 5, 'barkB'], [2.2, 4.5, 'sapW'], [0.01, 2.2, 'heart']]) { const m = add(new THREE.RingGeometry(r0, r1, 22, 1, rx > 0 ? Math.PI : 0, Math.PI), c, 0, yy, 0, {parent: g, cast: false, mat: {smooth: true, side: DS}}); m.rotation.x = rx; } }
    return g; };
  const main = piece(2, 40), slice = piece(0, 1.94);
  const TX = [2.5, 2.95, 3.4, 3.85, 4.25].flatMap((x) => [x, -x]);
  for (const x of TX) { add(new THREE.PlaneGeometry(0.34, 38), 'x', x, 21, 0.05, {parent: main, cast: false, material: basic('#d9b577')}); add(new THREE.PlaneGeometry(0.34, 1.94), 'x', x, 0.97, 0.05, {parent: slice, cast: false, material: basic('#d9b577')}); }
  const tubeM = new THREE.MeshStandardMaterial({color: '#3aa4ea', roughness: 0.3, emissive: '#1f86cc', emissiveIntensity: 0.45});
  const tw = TX.map((x) => add((() => { const g = new THREE.CylinderGeometry(0.15, 0.15, 1, 8); g.translate(0, 0.5, 0); return g; })(), 'x', x, 0, 0.14, {parent: TR, material: tubeM, cast: false}));
  const fdM = basic('#eaf9ff'), fd = []; TX.forEach((x, i) => { for (let k = 0; k < 5; k++) fd.push([add(new THREE.SphereGeometry(0.17, 8, 6), 'x', x, 0, 0.27, {parent: TR, material: fdM, cast: false}), (k + hash3(i, 1, 1)) / 5]); });
  const amb = new THREE.MeshStandardMaterial({color: '#e8971c', roughness: 0.15, emissive: '#b85a00', emissiveIntensity: 0.4, transparent: true, opacity: 0.93});
  const resinSet = (y) => { const g = new THREE.Group(); g.position.y = y; TR.add(g); const Ls = []; for (let i = 0; i < 15; i++) { const x = -4.6 + i * 0.657, e = 1 - Math.abs(x) / 5; Ls.push([add(new THREE.SphereGeometry(0.62, 12, 8), 'x', x, -0.1, -0.15, {parent: g, material: amb, cast: false}), e, 0.55 + 0.6 * hash3(i, 3, 2)]); }
    const back = add(new THREE.CylinderGeometry(4.9, 4.6, 0.5, 22, 1, false, Math.PI / 2, Math.PI), 'x', 0, -0.28, 0, {parent: g, material: amb, cast: false}); const pl = TX.map((x) => add(new THREE.CapsuleGeometry(0.19, 0.9, 4, 8), 'x', x, 0.55, 0.2, {parent: g, material: amb, cast: false}));
    const f = (v) => { g.visible = v > 0.01; Ls.forEach(([m, e, k]) => { const u = sm((v - e * 0.55) / 0.4); m.visible = u > 0.02; m.scale.set(u, u * k * 1.5, u); }); back.visible = v > 0.6; back.scale.y = Math.max(0.01, sm((v - 0.6) / 0.3)); pl.forEach((m) => { const u = sm((v - 0.45) / 0.4); m.visible = u > 0.02; m.scale.setScalar(Math.max(0.01, u)); }); }; f.g = g; return f; };
  const resA = resinSet(0), resB = resinSet(2);
  // бак и вода
  const tank = new THREE.Group(); L[1].add(tank); { const gl = (w, h, d, x, y, z) => { const m = add(new THREE.BoxGeometry(w, h, d), 'x', x, y, z, {parent: tank, material: glassM, cast: false, recv: false, ro: 6}); return m; };
    gl(18, 14, 0.4, 0, -2, 6.4); gl(0.4, 14, 12.4, -9, -2, 0); gl(0.4, 14, 12.4, 9, -2, 0); gl(18, 14, 0.4, 0, -2, -6.4);
    for (const z of [-6.4, 6.4]) box(18.8, 0.6, 0.8, 'green', 0, 5.2, z, {parent: tank, r: 0.1}); for (const x of [-9, 9]) box(0.8, 0.6, 13.4, 'green', x, 5.2, 0, {parent: tank, r: 0.1}); box(18.8, 0.7, 13.4, 'green', 0, -8.7, 0, {parent: tank, r: 0.1}); }
  const twM = basic('#1f86d8', {transparent: true, opacity: 0.62, depthWrite: false}), tws = add((() => { const g = new THREE.BoxGeometry(17.5, 1, 12.3); g.translate(0, 0.5, 0); return g; })(), 'x', 0, -8.3, 0, {parent: tank, material: twM, cast: false, recv: false, ro: 5});
  const surf = add(new THREE.PlaneGeometry(17.5, 0.35), 'x', 0, 0, 6.65, {parent: tank, cast: false, recv: false, material: basic('#d6f0ff', {transparent: true, opacity: 0.85, depthWrite: false}), ro: 7});
  // линия «2 см», пила
  const line = new THREE.Group(); TR.add(line); { const y = basic('#ffd23a'); for (let i = -7; i <= 7; i++) add(new THREE.PlaneGeometry(0.62, 0.22), 'x', i, 2, 0.5, {parent: line, material: y, cast: false}); add(new THREE.PlaneGeometry(0.2, 2), 'x', 6.6, 1, 0.5, {parent: line, material: y, cast: false}); add(new THREE.PlaneGeometry(1.2, 0.2), 'x', 6.6, 0, 0.5, {parent: line, material: y, cast: false}); }
  const saw = new THREE.Group(); L[1].add(saw); { const s = new THREE.Shape(), n = 26, W = 26; s.moveTo(-13, 0); for (let i = 0; i < n; i++) { s.lineTo(-13 + (i + 0.5) * W / n, -0.75); s.lineTo(-13 + (i + 1) * W / n, 0); } s.lineTo(13, 5.4); s.lineTo(-13, 3); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {depth: 0.14, bevelEnabled: false}); g.rotateX(Math.PI / 2); add(g, 'x', 0, 0.07, 0, {parent: saw, material: new THREE.MeshStandardMaterial({color: '#8c9fae', roughness: 0.45, metalness: 0.1, flatShading: true, side: DS})}); box(6, 1.8, 5.8, 'handle', 15.4, 0, 3, {parent: saw, r: 0.6}); box(2.4, 2.1, 2.6, 'dark', 15.8, 0, 3, {parent: saw, r: 0.5}); }
  const dust = []; { const r = rnd(8); for (let i = 0; i < 26; i++) dust.push([add(blob(0.16 + 0.12 * r(), i, 0.3, 1.5, 1, 1, 1, 0), 'sapW', 0, 0, 0, {parent: L[1], cast: false}), r() * 10 - 5, r(), r() - 0.5]); }
  // сахар, аспирин, кресты
  const sug = new THREE.Group(), pil = new THREE.Group(); L[1].add(sug, pil); sug.position.set(-4.3, -9, 13); pil.position.set(4.1, -9, 13);
  for (const [x, y, z, a] of [[-1.3, 0.9, 0, 0.2], [1.1, 0.9, 0.3, -0.3], [-0.1, 2.75, 0.1, 0.5]]) box(1.9, 1.75, 1.9, '#fdfbf5', x, y, z, {parent: sug, r: 0.14, rot: [0, a, 0]});
  { cyl(1.1, 1.1, 4.4, 'gift1', 0.9, 2.3, -0.6, {parent: pil, seg: 18}); cyl(1.2, 1.2, 0.8, 'frame', 0.9, 4.8, -0.6, {parent: pil, seg: 18}); cyl(1.13, 1.13, 1.8, 'frame', 0.9, 2.3, -0.6, {parent: pil, seg: 18}); for (const [x, y, z] of [[-1.5, 0.3, 0.6], [-1.3, 0.8, 0.5], [0.1, 0.3, 1.6]]) cyl(0.85, 0.85, 0.42, '#fdfbf5', x, y, z, {parent: pil, seg: 16}); }
  const crossX = (x, y, z, k, p) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); for (const s of [-1, 1]) { const m = add(new THREE.PlaneGeometry(6.4 * k, 0.95 * k), 'x', 0, 0, s * 0.02, {parent: g, cast: false, material: basic('#e03a2c', {depthTest: false, transparent: true}), ro: 30}); m.rotation.z = s * Math.PI / 4; } return g; };
  const xs = [crossX(-4.1, -6.9, 16, 0.85, L[1]), crossX(4.1, -6.9, 16, 0.85, L[1])];

  // ── спил лицом к зрителю
  const D = L[3]; { wall(D, -36, -11, [-15, 15]); box(120, 2, 60, 'tableT', 0, -10.05, 0, {parent: D, r: 0.2}); for (let i = -11; i <= 11; i++) box(0.14, 0.1, 60, 'woodDark', i * 5, -9.05, 0, {parent: D, r: 0.02, cast: false}); const pl = new THREE.PointLight('#ffd9ae', 170, 90, 1.5); pl.position.set(-20, 26, 28); D.add(pl); }
  const arc = (r0, r1, a0, a1, dep, role, p, o = {}) => { const s = new THREE.Shape(); s.absarc(0, 0, r1, a0, a1, false); s.absarc(0, 0, r0, a1, a0, true); s.closePath(); const g = new THREE.ExtrudeGeometry(s, {depth: dep, bevelEnabled: false, curveSegments: 8}); return add(g, role, 0, 0, -dep, {parent: p, ...o}); };
  const dc = new THREE.Group(); D.add(dc); { const s = new THREE.Shape(); s.absarc(0, 0, 4.75, 0, Math.PI * 2, false); add(new THREE.ExtrudeGeometry(s, {depth: 3, bevelEnabled: false, curveSegments: 24}), 'heart', 0, 0, -3, {parent: dc}); for (const rr of [0.7, 1.5, 2.3, 3.1, 3.9]) add(new THREE.RingGeometry(rr, rr + 0.13, 40), 'x', 0, 0, 0.05, {parent: dc, cast: false, material: basic('#a8703f')}); }
  box(7, 1.7, 5, 'woodDark', 0, -8.2, -1.5, {parent: D, r: 0.2});
  const sapR = new THREE.MeshStandardMaterial({color: '#f0d6a2', roughness: 0.8}), seg = []; for (let i = 0; i < 12; i++) { const a0 = i * Math.PI / 6 + 0.012, a1 = (i + 1) * Math.PI / 6 - 0.012, g = new THREE.Group(); dc.add(g); arc(4.85, 7.3, a0, a1, 3, 'x', g, {material: sapR}); arc(7.32, 8, a0, a1, 3, 'barkA', g); const dots = []; for (let k = 0; k < 3; k++) for (const rr of [5.35, 6.1, 6.85]) { const a = lerp(a0, a1, (k + 0.5) / 3) + (rr - 6) * 0.05; const m = add(new THREE.CircleGeometry(0.28, 12), 'x', Math.cos(a) * rr, Math.sin(a) * rr, 0.08, {parent: g, cast: false, material: basic('#2f9ff0')}); dots.push(m); } seg.push([g, (a0 + a1) / 2, dots]); }

  // ── двор: снег, лес, дом, две ёлки и огонь
  const Y = L[2]; { const X = 300, st = 6, nx = 100, nz = 60, P = [], I = []; const S = (x, z) => sm((Math.hypot(x, z) - 26) / 60) * (6 * vnoise(x * 0.02, 1, z * 0.02) + 1.4 * vnoise(x * 0.08, 2, z * 0.08)) + 26 * sm((-z - 110) / 120) * (0.6 + 0.6 * vnoise(x * 0.012, 5, 1));
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = -X + i * st, z = 90 - j * st; P.push(x, S(x, z), z); } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); add(g, 'snow', 0, 0, 0, {parent: Y, cast: false});
    const keep = new Set(scene.children); const r = rnd(4); for (let i = 0; i < 60; i++) { const x = -150 + r() * 300, z = -48 - r() * 130; if (Math.abs(x + 26) < 16 && z > -75) continue; K.fir(x, S(x, z) - 0.4, z, 5 + r() * 4, true); }
    house(K, -26, -62, -48, {snow: true}); 
    scene.children.filter((o) => !keep.has(o)).forEach((o) => Y.add(o)); }
  const D1 = makeTree(Y, -5.8, {seed: 9, s: 0.8, y: 0.2}), D2 = makeTree(Y, 5.8, {seed: 5, s: 0.8, y: 0.2}); for (const x of [-5.8]) crossStand(Y, x, 0, 0.1, 0.72);
  // живая — в ведре
  cyl(2.3, 1.8, 3, 'gift3', 5.8, 1.9, 0, {parent: Y, seg: 16});
  for (const [x, z, s] of [[-17, 6, 2.4], [16, 8, 2.8], [0, 14, 2], [-10, 20, 2.6], [11, 22, 2.4], [-3, 27, 2.2], [5, 31, 2]]) add(blob(s, x, 0.2, 1.3, 1.8, 0.45, 1), 'snow', x, 0.2, z, {parent: Y, cast: false});
  { const keep = new Set(scene.children); for (const [x, z, s] of [[-8.6, 22, 1.5], [8.8, 24, 1.6], [-5.6, 31, 1], [6.4, 33, 0.9], [-18, 4, 3], [18, 2, 3.2]]) K.fir(x, 0, z, s, true); scene.children.filter((o) => !keep.has(o)).forEach((o) => Y.add(o)); }
  const flG = (() => { const g = new THREE.ConeGeometry(0.5, 1.6, 6, 1); g.translate(0, 0.5, 0); return g; })(), NF = 90, fl = new THREE.InstancedMesh(flG, basic('#fff'), NF); fl.frustumCulled = false; Y.add(fl);
  const fl2 = new THREE.InstancedMesh(flG, basic('#fff'), 8); fl2.frustumCulled = false; Y.add(fl2); const cF = [new THREE.Color('#ffc93c'), new THREE.Color('#ff8420'), new THREE.Color('#d83c10')], cc = new THREE.Color();
  const fR = rnd(12), FD = Array.from({length: NF}, () => ({u: Math.pow(fR(), 1.35), a: fR() * 6.283, p: fR(), r: Math.sqrt(fR())}));
  const smk = puff(Y, 22, '#4a4650'), smk2 = puff(Y, 6, '#c9ccd4'); const fLight = new THREE.PointLight('#ff8a3a', 0, 90, 1.4); fLight.position.set(-5.8, 10, 9); Y.add(fLight);
  const torch = [-1, 1].map((s) => { const g = new THREE.Group(); Y.add(g); const m = cyl(0.16, 0.2, 8, 'wood', 0, 0, 4, {parent: g}); m.rotation.x = Math.PI / 2 - 0.25; const f = add(flG, 'x', 0, 1.1, 0, {parent: g, cast: false, material: basic('#ffb02e')}); f.scale.setScalar(0.8); return [g, f, s]; });
  const clouds = [cloud(sky, -120, 110, -260, 12, 61), cloud(sky, 90, 130, -280, 14, 62)];
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

  const animate = (q) => {
    const t = q.t ?? 0, loc = Math.round(q.loc ?? 0); L.forEach((g, i) => (g.visible = i === loc));
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * 0.4 * (i + 1); });
    if (loc !== 2) flakes.forEach(([m, x, ph, y0]) => { const u = (ph + t * 0.06) % 1; m.position.y = y0 + 26.4 - 14.6 * u; m.position.x = x + 0.4 * Math.sin(t * 0.8 + ph * 9); });
    if (loc === 0) {
      const w = cl(q.wilt ?? 0); A.set(cl(q.wiltA ?? 0)); Bt.set(w); const ar = cl(q.art ?? 0); Art.g.visible = ar > 0.01; if (ar > 0.01) { Art.set(0); Art.g.scale.setScalar(0.86 * Math.max(0.01, sm(ar))); }
      const f = cl(q.fall ?? w); for (let i = 0; i < 46; i++) { const a = i * 2.4, rr = 1 + 5 * hash3(i, 1, 1), ph = hash3(i, 2, 1), tau = (t * 0.32 + ph) % 1, y = lerp(5 + 9 * (1 - rr / 6.4), 0.7, tau); Q1.setFromEuler(new THREE.Euler(tau * 5 + i, i, tau * 3)); const s = f > ph * 0.9 ? 1 : 0; fallN.setMatrixAt(i, s ? M4.compose(V1.set(BX + Math.sin(a) * rr + 0.4 * Math.sin(t * 2 + i), y, Math.cos(a) * rr), Q1, V2.set(1.3, 1.3, 1.3)) : ZERO); } fallN.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 420; i++) { const a = i * 2.39996, rr = 7.2 * Math.sqrt(hash3(i, 5, 1)); Q1.setFromEuler(new THREE.Euler(0.2 * hash3(i, 1, 4), i * 1.7, 0)); const s = sm((f - 0.8 * i / 420) * 6); pileN.setMatrixAt(i, s > 0.01 ? M4.compose(V1.set(BX + Math.sin(a) * rr, 0.6 + 0.35 * hash3(i, 7, 7) * (1 - rr / 7.5), 1 + Math.cos(a) * rr), Q1, V2.setScalar(1.25 * s)) : ZERO); } pileN.instanceMatrix.needsUpdate = true;
      const sp = cl(q.sap ?? 0), top = 18 * sp; sapG.visible = sp > 0.01; if (sapG.visible) { sapT.scale.set(1, Math.max(0.01, top), 1); sapB.forEach(([m, y, l]) => { const u = sm((top + 1.2 - y) / 2.6); m.visible = u > 0.02; m.scale.set(1, Math.max(0.01, u * l), 1); }); sapD.forEach((m, i) => { const u = (t * 0.16 + i / 7) % 1; m.position.set(0, 1.4 + u * 16.5, 0); m.visible = m.position.y < top + 1; m.scale.setScalar(1 - 0.55 * u); }); }
      const vp = cl(q.vap ?? 0); vap.forEach((m, i) => { const u = (t * 0.2 + hash3(i, 1, 9)) % 1, a = i * 2.4, uu = hash3(i, 4, 9), rr = lerp(6, 1.5, uu); m.position.set(Math.sin(a) * rr, 5 + 13 * uu + 4.5 * u, Math.cos(a) * rr + 1.5); m.scale.setScalar(1.6 + 2.2 * u); m.material.opacity = 0.85 * vp * sm(u * 5) * sm((1 - u) * 2.2); m.visible = vp > 0.02; });
      const dr = q.drunk ?? -1; bot.forEach(([w2, gs], i) => { const on = dr >= 0; w2.visible = on; gs.forEach((m) => (m.visible = on)); const v = 1 - cl(dr - i); w2.scale.y = Math.max(0.01, 3.2 * v); if (v < 0.01) w2.visible = false; });
      for (const b of [A.bulbs, Bt.bulbs]) b.material.color.set('#ffdf90').multiplyScalar(0.92 + 0.08 * Math.sin(t * 1.6));
    }
    if (loc === 1) {
      const ty = q.ty ?? 0; TR.position.y = ty; const dp = cl(q.drop ?? 0), cutOff = (q.drop ?? 0) > 0.001; const gone = (q.gone ?? 0) > 0.5;
      slice.visible = !gone; slice.position.y = -dp * dp * (ty + 8.9); slice.position.z = 0.8 * dp; slice.rotation.z = 0.5 * Math.sin(dp * Math.PI) * 0.5;
      resA(gone ? 0 : cl(q.resin ?? 0)); resB(cl(q.resB ?? 0)); resA.g.position.copy(slice.position); resA.g.rotation.copy(slice.rotation);
      tank.visible = (q.tank ?? 1) > 0.5; const lv = q.lvl ?? 4; tws.scale.y = Math.max(0.01, lv + 8.3); surf.position.y = lv;
      const y0 = gone || cutOff ? 2 : 0, base = y0 + 12 * cl(q.air ?? 0), topY = y0 + 38 * cl(q.fill ?? 1); tw.forEach((m, i) => { const j = 1.5 * hash3(i, 2, 2), b = base + (base > y0 ? j : 0), h = topY - b + (q.fill < 1 ? j - 1.5 : 0); m.visible = h > 0.05; m.position.y = b; m.scale.y = Math.max(0.01, h); });
      const fw = cl(q.flow ?? 0); fd.forEach(([m, ph]) => { const u = (t * 0.17 + ph) % 1, y = y0 + 0.4 + u * 30; m.position.y = y; m.visible = fw > 0.05 && y < topY - 1 && y > base; m.scale.setScalar(Math.max(0.01, fw)); });
      const li = cl(q.line ?? 0); line.visible = li > 0.01; line.scale.set(Math.max(0.01, sm(li)), 1, 1);
      const sw = q.saw ?? -1; saw.visible = sw >= 0; const act = sw > 0.02 && sw < 0.98 ? 1 : 0; saw.position.set(1 + 3 * Math.sin(t * 10) * (sw > 0.02 ? 1 : 0), ty + 1.97, lerp(9, -4.6, cl(sw)));
      dust.forEach(([m, x, ph, vx]) => { const u = (t * 1.1 + ph) % 1; m.visible = act > 0 && sw > 0.25; m.position.set(x + vx * 3 * u, ty + 1.8 - 16 * u * u, 0.8 + 2 * u); });
      const sg = q.sug ?? 0; [sug, pil].forEach((g, i) => { const u = cl(sg * 1.8 - i * 0.8); g.visible = u > 0.01; g.position.y = -9 + 26 * (1 - u) * (1 - u); }); const no = q.no ?? 0; xs.forEach((g, i) => { const u = sm(cl(no * 1.8 - i * 0.8)); g.visible = u > 0.02; g.scale.setScalar(Math.max(0.01, u)); });
    }
    if (loc === 3) {
      const dk = cl(q.drink ?? 0), sh = q.shave ?? 0; sapR.color.set('#f0d6a2').lerp(cc.set('#a9d6f0'), 0.75 * dk);
      seg.forEach(([g, a, dots], i) => { const u = cl(sh * 1.7 - 0.7 * i / 11), d = u * u * 15; g.position.set(Math.cos(a) * d * 0.7, Math.sin(a) * d * 0.7 - u * u * 12, 5 * u); g.rotation.z = u * (i % 2 ? 0.8 : -0.8); g.visible = u < 0.99; dots.forEach((m, k) => m.scale.setScalar(Math.max(0.01, dk * (0.85 + 0.25 * Math.sin(t * 3 + k + i))))); });
    }
    if (loc === 2) {
      const f1 = cl(q.fire1 ?? 0), ch = cl(q.char ?? 0); D1.set(1 - 0.0, ch); D2.set(0);
      for (let i = 0; i < NF; i++) { const d = FD[i], u = (t * 1.3 + d.p) % 1, lim = f1 * 1.15, on = d.u < lim ? 1 : 0, hh = 4 + 11.5 * d.u, rr = lerp(5, 0.7, d.u) * (0.35 + 0.65 * d.r) * (1 - 0.45 * ch); const s = on * f1 * (1.9 - 0.7 * d.u) * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.08)) * (1 - 0.35 * ch);
        Q1.setFromEuler(new THREE.Euler(0.15 * Math.sin(i + t * 5), i, 0.15 * Math.cos(i * 2 + t * 4))); fl.setMatrixAt(i, s > 0.03 ? M4.compose(V1.set(-5.8 + Math.sin(d.a) * rr * (1 - 0.4 * u), hh + u * 4.6, Math.cos(d.a) * rr * (1 - 0.4 * u) + 0.8), Q1, V2.set(s, s * 1.5, s)) : ZERO); cc.copy(cF[0]).lerp(cF[1], cl(u * 2)).lerp(cF[2], cl(u * 2 - 0.9)); fl.setColorAt(i, cc); } fl.instanceMatrix.needsUpdate = true; if (fl.instanceColor) fl.instanceColor.needsUpdate = true;
      const f2 = cl(q.fire2 ?? 0); for (let i = 0; i < 8; i++) { const u = (t * 1.3 + i / 8) % 1, s = f2 * 1.3 * Math.sin(Math.PI * u); Q1.setFromAxisAngle(YA, i); fl2.setMatrixAt(i, s > 0.03 ? M4.compose(V1.set(4.4 + Math.sin(i * 2.4) * 0.9, 4 + u * 1.8, 4.4 + 0.5 * Math.cos(i * 3)), Q1, V2.set(s, s * 1.4, s)) : ZERO); fl2.setColorAt(i, cc.copy(cF[0]).lerp(cF[1], u)); } fl2.instanceMatrix.needsUpdate = true; if (fl2.instanceColor) fl2.instanceColor.needsUpdate = true;
      smk.forEach((m, i) => { const u = (t * 0.28 + i / 22) % 1; m.position.set(-5.8 + 3 * u + 1.6 * Math.sin(i * 2), 15 + 20 * u, -1); m.scale.setScalar(4 + 9 * u); m.material.opacity = 0.5 * sm(Math.max(f1 * 1.4 - 0.4, 0)) * sm(u * 5) * (1 - u); });
      const s2 = cl(q.smoke2 ?? 0); smk2.forEach((m, i) => { const u = (t * 0.45 + i / 6) % 1; m.position.set(4.4 + Math.sin(i) * 0.6, 4.6 + 7 * u, 5); m.scale.setScalar(1 + 3 * u); m.material.opacity = 0.7 * s2 * (1 - u) * sm(u * 5); });
      fLight.intensity = 330 * f1 * (0.92 + 0.08 * Math.sin(t * 9)) * (1 - 0.4 * ch); const ig = q.ig ?? 0; torch.forEach(([g, f, s]) => { const k = sm(cl(ig)); g.visible = ig > 0.01; g.position.set(s * 5.8 - 1.8, 3 , lerp(26, 6, k)); f.scale.set(0.8, 0.8 + 0.12 * Math.sin(t * 11), 0.8); });
    }
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
