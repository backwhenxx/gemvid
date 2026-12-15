// @ts-nocheck
// Мир «Туманоуловитель» (16.12, «Разберём!»), 1 ед. = 1 м. Пустыня Атакама: гребень горы вдоль x (z≈0, y≈0),
// со стороны −z обрыв к океану и «море облаков» (каманчака), со стороны +z пологий склон к деревне (бак, домики, дорога).
// В центре — сетка 12×4 м (x −6..6, y 2..6) на двух столбах, два слоя (z 0 и −0.35), жёлоб снизу, бочка, труба вниз к баку.
// q: t, fog (море облаков поднимается 0..1), flow (поток клочьев тумана сквозь сетку 0..1), pz (клочья гаснут за этим z),
//    dens (−1 редкая … 0 норма … 1 плотная: ветер обходит), drops (капли на нитях 0..1), gut (вода в жёлобе 0..1),
//    l2 (второй слой разворачивается сверху 0..1), meas (жёлтые мерки 12 м и 4 м 0..1), wind (стрелка ветра 0..1),
//    pipe (стрелки воды по трубе 0..1), tank (уровень в баке деревни 0..1), many (ещё 50 сеток на гребне 0..1),
//    truck (цистерна по дороге 0..1, −1 — нет)
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 0.3;
export const SKYFOLLOW = true;
const cl = (v) => Math.min(1, Math.max(0, v));
const DS = THREE.DoubleSide;
const crest = (x) => 1.2 * Math.sin(x * 0.017 + 0.6) + 0.8 * vnoise(x * 0.03, 3, 1) - 0.8;
export function S(x, z) {
  const c = crest(x) * sm((Math.abs(x) - 10) / 30);
  const pad = sm((Math.abs(z) - 4) / 6);
  let y = z < 0 ? -150 * sm(-z / 300) - 10 * sm(-z / 40) : -48 * sm(z / 230) - 2 * sm(z / 30);
  y += pad * (1.5 * vnoise(x * 0.05, 1, z * 0.05) + 5 * vnoise(x * 0.012, 2, z * 0.012) * sm(Math.abs(z) / 40));
  return c + y * pad + (1 - pad) * 0;
}
export const TX = 56, TZ = 186;
const TY = S(TX, TZ) - 0.5;
const ROAD = [[-160, 250], [-90, 232], [-30, 214], [20, 200], [TX - 9, TZ + 7]];
export const T = {
  net: [3.2, 5.6, 0.05], drop: [0.6, 3.5, 0.08], gutter: [3.5, 1.85, 0.1], l2: [-4.5, 5.4, -0.4], barrel: [7.3, 1.1, 0.6],
  post: [-6.4, 6.8, -0.17], wid: [0, 1.25, 0.6], hgt: [6.9, 4, 0.6], sea: [-40, -6, -140], tank: [TX, TY + 3.2, TZ], village: [TX + 22, TY + 6, TZ + 26],
  truck: [TX - 9, S(TX - 9, TZ + 7) + 2.5, TZ + 7], ridge: [-70, 3, 0], fogin: [-4, 4.5, -6],
};
export const ORBITS = {
  hook: {c: [0, 4, 0], r: [26, 15], h: [7, 2], a: [-150, 0], fov: 42},
  mid: {c: [0, 4, 0], r: [15, 21], h: [2, 6], a: [35, -55], fov: 42},
  fin: {c: [0, 4, 0], r: [15, 26], h: [2, 7], a: [0, -150], fov: 42},
};
const oEnd = (o) => { const a = o.a[1] * Math.PI / 180; return {pos: [o.c[0] + o.r[1] * Math.sin(a), o.c[1] + o.h[1], o.c[2] + o.r[1] * Math.cos(a)], look: [...o.c], fov: o.fov}; };
export const CAMS = {
  hookEnd: oEnd(ORBITS.hook), midEnd: oEnd(ORBITS.mid),
  net: {pos: [5, 4.3, 11], look: [0.5, 3.9, 0], fov: 42},
  netC: {pos: [1.8, 4.0, 3.6], look: [0.6, 3.7, 0], fov: 40},
  wide: {pos: [30, 12, 34], look: [-4, 0, -20], fov: 44},
  meas: {pos: [3, 4.2, 15], look: [0.3, 3.9, 0], fov: 42},
  sea: {pos: [14, 7, 16], look: [-22, -12, -110], fov: 44},
  side: {pos: [20, 6, 3], look: [0, 4, -5], fov: 42},
  macro: {pos: [0.9, 3.45, 1.25], look: [0.55, 3.2, 0], fov: 40},
  gutter: {pos: [3.6, 2.7, 3.4], look: [3.2, 1.9, 0], fov: 40},
  top: {pos: [15, 15, 13], look: [0, 3.5, -3], fov: 44},
  top2: {pos: [17, 13.5, 9.5], look: [0, 3.5, -3], fov: 44},
  up2: {pos: [TX + 6, TY + 9, TZ + 22], look: [-10, 3, 0], fov: 36},
  barrel: {pos: [11, 3.2, 6], look: [6, 1.5, 0], fov: 42},
  pipe: {pos: [11, 5.5, -3], look: [38, -26, 120], fov: 46},
  up3: {pos: [70, 18, 55], look: [-40, 0, 0], fov: 50},
  tankC: {pos: [TX + 10, TY + 11, TZ + 12], look: [TX, TY + 2, TZ], fov: 42},
  ridge: {pos: [25, 9, 30], look: [-60, 0, -2], fov: 46},
  village: {pos: [TX + 4, TY + 24, TZ + 48], look: [TX - 18, TY, TZ + 4], fov: 44},
  up: {pos: [TX + 6, TY + 7, TZ + 22], look: [5, 4, 0], fov: 44},
  cover: {pos: [5, 4.6, 12], look: [0.5, 4, 0], fov: 42},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 150; scene.fog.far = 580; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -40; c.right = 40; c.top = 40; c.bottom = -40; c.far = 160; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, {rock: '#9a7f66', rockD: '#7a6350', shrub: '#8b9a6c', shrub2: '#a3a878', cactus: '#6f8a5a', pole: '#8a6a4a', mesh: '#26302b',
    gutter: '#c9cdd0', barrel: '#2f6fb8', hose: '#2a2a2a', concrete: '#bdb5a8', conc2: '#a59d90', wA: '#e9c9a2', wB: '#d98f6b', wC: '#9fc2c9', wD: '#efe3c8', wE: '#c9d6a3',
    roof: '#8c7a6a', glassDark: '#33404a', door: '#6b4a32', ylw: '#f2c230', cab: '#e8e4dc', tankT: '#d9dde0', tire: '#222222', drop: '#8fcaf0', ocean: '#2f6f9a'});
  const {add, box, cyl, blob, cloud, M} = K;

  // ── земля: охра, ржавчина, серо-бурые осыпи; дорога — светлее
  { const X0 = -420, X1 = 420, Z0 = 320, Z1 = -340, st = 3.5, nx = Math.round((X1 - X0) / st), nz = Math.round((Z0 - Z1) / st), P = [], C = [], I = [], c = new THREE.Color();
    const cA = new THREE.Color('#b98a5c'), cB = new THREE.Color('#cfa775'), cC = new THREE.Color('#8f6a4f'), cR = new THREE.Color('#ddc79e');
    const roadD = (x, z) => { let d = 1e9; for (let k = 0; k < ROAD.length - 1; k++) { const [ax, az] = ROAD[k], [bx, bz] = ROAD[k + 1], vx = bx - ax, vz = bz - az, u = cl(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)); d = Math.min(d, Math.hypot(x - ax - u * vx, z - az - u * vz)); } return d; };
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { let x = X0 + i * st, z = Z0 - j * (Z0 - Z1) / nz;
      if (i > 0 && j > 0 && i < nx && j < nz && Math.hypot(x, z) > 14) { x += (hash3(i, j, 1) - 0.5) * 1.4; z += (hash3(i, j, 2) - 0.5) * 1.4; }
      P.push(x, S(x, z) + (Math.hypot(x, z) > 14 ? (hash3(i, j, 3) - 0.5) * 0.2 : 0), z);
      c.copy(cA).lerp(cB, vnoise(x * 0.025, 0, z * 0.025)).lerp(cC, hash3(i, j, 4) * 0.35 + (z < -20 ? 0.25 : 0)).lerp(cR, 1 - sm((roadD(x, z) - 2.5) / 2)); C.push(c.r, c.g, c.b); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, cc = a + nx + 1, d = cc + 1; I.push(a, cc, b, b, cc, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: DS})); m.receiveShadow = true; scene.add(m); }
  // океан далеко внизу
  { const g = new THREE.PlaneGeometry(1400, 900); g.rotateX(-Math.PI / 2); add(g, 'ocean', 0, -132, -700, {cast: false, recv: false, mat: {smooth: true}}); }
  // камни, кусты «лома» (зелень от тумана), кактусы-колонны
  { const r = rnd(7); for (let i = 0; i < 260; i++) { const x = (r() - 0.5) * 300, z = -30 + r() * 250; if (Math.hypot(x, z) < 9 || Math.hypot(x - TX, z - TZ) < 30) continue;
      const near = Math.abs(z) < 60, kind = r(); const y = S(x, z);
      if (kind < 0.45) add(blob(0.3 + r() * 0.9, 40 + i, 0.3, 1.3, 1.2, 0.6, 1), r() < 0.5 ? 'rock' : 'rockD', x, y + 0.1, z, {cast: near});
      else if (kind < 0.85) add(blob(0.5 + r() * 0.8, 400 + i, 0.25, 2, 1.3, 0.65, 1.2, 1), r() < 0.5 ? 'shrub' : 'shrub2', x, y + 0.25, z, {cast: near});
      else { const h = 1.6 + r() * 1.8, g = new THREE.Group(); g.position.set(x, y - 0.1, z); scene.add(g); cyl(0.22, 0.26, h, 'cactus', 0, h / 2, 0, {parent: g, seg: 8});
        add(new THREE.SphereGeometry(0.22, 8, 6), 'cactus', 0, h, 0, {parent: g});
        if (r() < 0.7) { const s = r() < 0.5 ? 1 : -1; K.tube([[0, h * 0.45, 0], [s * 0.6, h * 0.5, 0], [s * 0.65, h * 0.8, 0]], 0.17, 'cactus', {parent: g, n: 8, rs: 6}); } } } }

  // ── сетка
  const NW = 6, NH = 2, Y0 = 2, Y1 = 6;
  const threads = (z) => { const G = new THREE.Group(), s = 0.6, th = 0.035, mat = M('mesh');
    const seg = (x1, y1, x2, y2) => { const L = Math.hypot(x2 - x1, y2 - y1); if (L < 0.05) return; const m = new THREE.Mesh(new THREE.BoxGeometry(L, th, th), mat); m.position.set((x1 + x2) / 2, (y1 + y2) / 2, z); m.rotation.z = Math.atan2(y2 - y1, x2 - x1); G.add(m); };
    // диагонали ±45° внутри прямоугольника
    for (const sg of [1, -1]) for (let c0 = -NW - 4; c0 <= NW + 4; c0 += s) { const pts = [];
      // линия y − Y0 = sg·(x − c0)
      for (const x of [-NW, NW]) { const y = Y0 + sg * (x - c0); if (y >= Y0 - 1e-6 && y <= Y1 + 1e-6) pts.push([x, y]); }
      for (const y of [Y0, Y1]) { const x = c0 + (y - Y0) / sg; if (x > -NW && x < NW) pts.push([x, y]); }
      if (pts.length >= 2) { pts.sort((a, b) => a[0] - b[0]); seg(pts[0][0], pts[0][1], pts[pts.length - 1][0], pts[pts.length - 1][1]); } }
    seg(-NW, Y0, NW, Y0); seg(-NW, Y1, NW, Y1); return G; };
  const L1 = threads(0); scene.add(L1);
  const l2G = new THREE.Group(); l2G.position.y = Y1; scene.add(l2G); const L2 = threads(-0.35); L2.position.y = -Y1; l2G.add(L2);
  const veilM = new THREE.MeshStandardMaterial({color: '#26302b', transparent: true, opacity: 0.3, depthWrite: false, side: DS, roughness: 1});
  const thM = M('mesh'); thM.transparent = true;
  const clothM = new THREE.MeshStandardMaterial({color: '#1d2622', transparent: true, opacity: 0, depthWrite: false, side: DS, roughness: 1});
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(2 * NW, Y1 - Y0), clothM); cloth.position.set(0, (Y0 + Y1) / 2, 0.12); cloth.renderOrder = 6; cloth.userData.noLine = true; scene.add(cloth);
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(2 * NW, Y1 - Y0), veilM); veil.position.set(0, (Y0 + Y1) / 2, -0.17); veil.renderOrder = 5; scene.add(veil);
  for (const sx of [-1, 1]) { cyl(0.13, 0.16, 7.6, 'pole', sx * 6.4, 3.6, -0.17, {seg: 8}); // столбы-эвкалипты, растяжки к анкерам
    for (const dz of [-5, 5]) K.tube([[sx * 6.4, 7.0, -0.17], [sx * 8.2, 3.5, -0.17 + dz * 0.5], [sx * 9.6, S(sx * 9.6, dz) + 0.15, dz]], 0.025, 'hose', {n: 12, rs: 4});
    for (const dz of [-5, 5]) add(blob(0.3, 90 + dz + sx, 0.3, 1.3), 'rock', sx * 9.6, S(sx * 9.6, dz) + 0.1, dz); }
  K.tube([[-6.4, 6.05, -0.17], [6.4, 6.05, -0.17]], 0.03, 'hose', {n: 4, rs: 4});
  // жёлоб, вода в нём, водосток, бочка
  { const g = new THREE.CylinderGeometry(0.2, 0.2, 13, 14, 1, true, Math.PI, Math.PI); g.rotateZ(Math.PI / 2); add(g, 'gutter', 0, 1.85, -0.17, {mat: {side: DS}});
    for (const sx of [-1, 1]) { const c = new THREE.CircleGeometry(0.2, 10, Math.PI, Math.PI); c.rotateY(Math.PI / 2); add(c, 'gutter', sx * 6.5, 1.85, -0.17, {mat: {side: DS}}); } }
  const gutW = box(12.9, 0.05, 0.3, 'drop', 0, 1.7, -0.17, {r: 0.02, cast: false, mat: {smooth: true, emissive: true, ei: 0.25}});
  K.tube([[6.4, 1.75, -0.17], [6.9, 1.55, 0.1], [7.25, 1.25, 0.5], [7.3, 1.0, 0.6]], 0.07, 'gutter', {n: 12, rs: 8});
  const BY = S(7.3, 0.6) - 0.05; cyl(0.38, 0.38, 1.0, 'barrel', 7.3, BY + 0.5, 0.6, {seg: 16, mat: {smooth: true}}); cyl(0.4, 0.4, 0.06, 'barrel', 7.3, BY + 1.0, 0.6, {seg: 16, mat: {smooth: true}});
  // труба вниз к баку деревни
  const pPts = []; { const A = [7.6, 0.9], B = [TX - 4.6, TZ]; for (let i = 0; i <= 70; i++) { const u = i / 70; const x = lerp(A[0], B[0], u) + 9 * Math.sin(u * Math.PI) * Math.sin(u * 7), z = lerp(A[1], B[1], u);
      pPts.push(new THREE.Vector3(x, (u > 0.97 ? lerp(S(x, z) + 0.3, TY + 3.3, (u - 0.97) / 0.03) : S(x, z) + 0.3), z)); } }
  pPts[0].set(7.5, BY + 0.25, 0.7);
  const pCurve = new THREE.CatmullRomCurve3(pPts); add(new THREE.TubeGeometry(pCurve, 300, 0.09, 6), 'hose', 0, 0, 0, {cast: false});
  const chevG = new THREE.ConeGeometry(0.32, 0.8, 10); chevG.translate(0, 0, 0);
  const chevM = new THREE.MeshStandardMaterial({color: '#3f9ae0', emissive: new THREE.Color('#3f9ae0'), emissiveIntensity: 0.6, roughness: 0.5});
  const NC = 40, chev = []; for (let i = 0; i < NC; i++) { const m = new THREE.Mesh(chevG, chevM); scene.add(m); chev.push(m); }

  // ── капли на нитях (передний слой) — растут, сливаются, стекают в жёлоб
  const ND = 110, dropIM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), new THREE.MeshStandardMaterial({color: '#bfe3fa', emissive: new THREE.Color('#7fc3ee'), emissiveIntensity: 0.35, roughness: 0.15, transparent: true, opacity: 0.92}), ND);
  dropIM.renderOrder = 7; scene.add(dropIM); const dP = [];
  { const r = rnd(21); for (let i = 0; i < ND; i++) { // узлы ромбов: x = k·0.3, y = Y0 + 0.3·m (k+m чётное)
      let k, m; do { k = Math.floor((r() - 0.5) * 38); m = 1 + Math.floor(r() * 12); } while ((k + m) % 2);
      dP.push({x: k * 0.3, y: Y0 + 0.3 * m, h: r(), sp: 0.18 + r() * 0.12}); } }
  // ── клочья тумана (поток сквозь сетку)
  const NF = 170, fogM = new THREE.MeshStandardMaterial({color: '#ffffff', emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.75, transparent: true, opacity: 0.16, depthWrite: false, roughness: 1});
  const fogIM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), fogM, NF); fogIM.renderOrder = 8; fogIM.userData.noLine = true; scene.add(fogIM);
  const fP = []; { const r = rnd(33); for (let i = 0; i < NF; i++) fP.push({x: (r() - 0.5) * 26, y: 1.4 + r() * 7.6, h: r(), h2: r(), s: 0.7 + r() * 1.1}); }
  // ── море облаков (каманчака) на стороне океана
  const seaG = new THREE.Group(); scene.add(seaG);
  { const r = rnd(55), m = new THREE.MeshStandardMaterial({color: '#f4f6f8', emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.3, roughness: 1});
    for (let i = 0; i < 90; i++) { const x = (r() - 0.5) * 900, z = -40 - r() * 520 - Math.abs(x) * 0.1, s = 22 + r() * 38; const o = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), m);
      o.scale.set(s * 1.4, s * 0.3, s); o.position.set(x, -24 - 0.12 * Math.max(0, -z - 60) * 0.3 + r() * 4, z); seaG.add(o); } }
  // ── стрелка ветра, мерки
  const arrowGeo = (len, w) => { const s = new THREE.Shape(), hw = w / 2, hl = w * 1.1; s.moveTo(0, -hw * 0.45); s.lineTo(len - hl, -hw * 0.45); s.lineTo(len - hl, -hw); s.lineTo(len, 0); s.lineTo(len - hl, hw); s.lineTo(len - hl, hw * 0.45); s.lineTo(0, hw * 0.45); s.closePath(); return new THREE.ShapeGeometry(s); };
  const windA = new THREE.Mesh(arrowGeo(7, 2.2), new THREE.MeshBasicMaterial({color: '#e8f3fb', side: DS, transparent: true, opacity: 0.85, depthWrite: false}));
  windA.rotation.y = -Math.PI / 2; windA.position.set(9.5, 7.8, -13); windA.renderOrder = 9; scene.add(windA);
  const measG = new THREE.Group(); measG.position.set(0, 4, 0); scene.add(measG);
  box(12, 0.09, 0.09, 'ylw', 0, -2.7, 0.6, {parent: measG, cast: false}); box(0.09, 4, 0.09, 'ylw', 6.95, 0, 0.6, {parent: measG, cast: false});
  for (const x of [-6, 6]) box(0.09, 0.4, 0.09, 'ylw', x, -2.7, 0.6, {parent: measG, cast: false}); for (const y of [-2, 2]) box(0.4, 0.09, 0.09, 'ylw', 6.95, y, 0.6, {parent: measG, cast: false});

  // ── ещё 50 сеток вдоль гребня
  const many = []; { const vM = new THREE.MeshStandardMaterial({color: '#26302b', transparent: true, opacity: 0.55, depthWrite: false, side: DS, roughness: 1});
    for (let k = 0; k < 50; k++) { const sx = k % 2 ? 1 : -1, x = sx * (22 + Math.floor(k / 2) * 13), z = 2 * Math.sin(x * 0.05), g = new THREE.Group(); g.position.set(x, S(x, z) - 0.1, z); g.rotation.y = 0.04 * Math.sin(x); scene.add(g);
      for (const px of [-6.4, 6.4]) cyl(0.18, 0.2, 7.6, 'pole', px, 3.7, 0, {parent: g, seg: 6});
      const v = new THREE.Mesh(new THREE.PlaneGeometry(12, 4), vM); v.position.set(0, 4, 0); v.renderOrder = 5; g.add(v);
      box(12.8, 0.3, 0.4, 'gutter', 0, 1.85, 0, {parent: g}); g.userData.k = Math.floor(k / 2); many.push(g); } }

  // ── деревня: бак, домики, церковь, дорога, цистерна
  { cyl(4.2, 4.2, 3.4, 'concrete', TX, TY + 1.7, TZ, {seg: 24, open: true, mat: {side: DS}}); add(new THREE.LatheGeometry([[4.12, 3.25], [4.5, 3.25], [4.5, 3.7], [4.12, 3.7], [4.12, 3.25]].map((p) => new THREE.Vector2(p[0], p[1])), 24), 'conc2', TX, TY, TZ, {mat: {side: DS}});
    const bot = new THREE.CircleGeometry(4.15, 24); bot.rotateX(-Math.PI / 2); add(bot, 'conc2', TX, TY + 0.35, TZ, {mat: {side: DS}}); }
  const tW = (() => { const g = new THREE.CircleGeometry(4.12, 24); g.rotateX(-Math.PI / 2); return add(g, 'water', TX, TY + 1, TZ, {cast: false, mat: {water: true, opacity: 0.9, smooth: true}}); })(); tW.renderOrder = 4;
  const hs = (x, z, w, d, h, ry, role) => { const y = S(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
    box(w, h + 2, d, role, 0, h / 2 - 1, 0, {parent: g, r: 0.08}); box(w + 0.6, 0.3, d + 0.6, 'roof', 0, h + 0.15, 0, {parent: g, r: 0.05});
    box(1.0, 2.0, 0.2, 'door', -w * 0.22, 1.0, d / 2 + 0.06, {parent: g, r: 0.03}); for (const sx of [0.2, 0.38]) box(0.9, 0.9, 0.2, 'glassDark', w * sx, h * 0.58, d / 2 + 0.06, {parent: g, r: 0.03});
    if (w > 6) box(0.9, 0.9, 0.2, 'glassDark', -w * 0.38, h * 0.58, d / 2 + 0.06, {parent: g, r: 0.03}); };
  { const r = rnd(61), roles = ['wA', 'wB', 'wC', 'wD', 'wE'];
    [[-22, 14], [-15, -10], [12, -12], [14, 6], [4, 16], [-8, 18], [24, 18], [28, -4], [-20, 24], [10, 30], [34, 30], [-36, 14], [40, 10], [22, 42], [-4, 40]]
      .forEach(([dx, dz], i) => hs(TX + dx, TZ + dz + 6, 6 + r() * 3, 5 + r() * 2, 3 + r() * 1.2, (r() - 0.5) * 0.4, roles[i % 5]));
    const cx = TX + 46, cz = TZ + 36, cy = S(cx, cz); box(7, 7, 12, 'wD', cx, cy + 2.5, cz, {r: 0.1}); box(3.4, 12, 3.4, 'wD', cx, cy + 5, cz + 6.5, {r: 0.1});
    add(new THREE.ConeGeometry(2.6, 3.4, 4), 'wB', cx, cy + 12.7, cz + 6.5, {rot: [0, Math.PI / 4, 0]}); box(1.2, 2.2, 0.2, 'door', cx, cy + 1.1, cz + 8.3, {r: 0.03}); }
  const rCurve = new THREE.CatmullRomCurve3(ROAD.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const truck = new THREE.Group(); scene.add(truck);
  { box(2.4, 2.3, 2.0, 'cab', 0, 1.65, 3.0, {parent: truck, r: 0.15}); box(2.2, 0.9, 0.12, 'glassDark', 0, 2.2, 4.02, {parent: truck, r: 0.03});
    box(2.5, 0.35, 7.6, 'hose', 0, 0.75, 0.3, {parent: truck, r: 0.05});
    const tk = cyl(1.05, 1.05, 5.2, 'tankT', 0, 2.0, -0.9, {parent: truck, seg: 18, mat: {smooth: true, rough: 0.5}}); tk.rotation.x = Math.PI / 2;
    for (const [x, z] of [[-1.15, 3], [1.15, 3], [-1.15, -1.2], [1.15, -1.2], [-1.15, -2.6], [1.15, -2.6]]) { const w = cyl(0.5, 0.5, 0.4, 'tire', x, 0.5, z, {parent: truck, seg: 14}); w.rotation.z = Math.PI / 2; } }
  // небо
  const clouds = [cloud(sky, -170, 150, -330, 14, 61), cloud(sky, 110, 175, -350, 17, 62), cloud(sky, 250, 140, -280, 12, 63), cloud(sky, -260, 165, -200, 13, 64)];

  const dm = new THREE.Matrix4(), dq = new THREE.Quaternion(), dv = new THREE.Vector3(), ds = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.5 + 0.2 * i); });
    const fog = sm(q.fog ?? 1); seaG.position.y = lerp(-22, 0, fog); seaG.position.x = t * 0.8;
    // второй слой разворачивается сверху вниз
    const l2 = sm(q.l2 ?? 1); l2G.visible = l2 > 0.01; l2G.scale.y = Math.max(0.01, l2);
    const dens = q.dens ?? 0; veilM.opacity = 0.3 - 0.24 * Math.max(0, -dens); cloth.visible = false; const tk2 = 1 + 6 * sm(dens); if (tk2 !== L1.userData.k) { L1.userData.k = tk2; for (const L of [L1, L2]) L.children.forEach((m) => m.scale.set(1, tk2, 1)); } thM.opacity = 1 - 0.7 * Math.max(0, -dens); 
    // поток тумана
    const flow = cl(q.flow ?? 1), pz = q.pz ?? 22, catchF = dens < 0 ? 0.5 * (1 + dens) : 0.5 + 0.2 * l2;
    for (let i = 0; i < NF; i++) { const f = fP[i]; const u = ((t * 3.2 / 52 + f.h) % 1 + 1) % 1, z = -30 + u * 52; let x = f.x, y = f.y, s = f.s;
      const inR = Math.abs(x) < 6.3 && y > 1.7 && y < 6.3;
      if (inR && dens > 0) { const ex = (6.8 + f.s - Math.abs(x)) * Math.sign(x || 1), ey = 6.8 + f.s - y; const a = sm((z + 10) / 9) * (1 - sm((z - 6) / 12)) * dens;
        if (Math.abs(ex) < ey * 1.3) x += ex * a; else y += ey * a; }
      if (inR && dens <= 0.01 && f.h2 < catchF) s *= 1 - sm((z + 1.6) / 1.6);
      s *= sm((z + 30) / 6) * (1 - sm((z - pz + 5) / 5)) * flow;
      dm.compose(dv.set(x, y, z), dq.identity(), ds.set(s * 1.5, s * 0.8, s * 1.3)); fogIM.setMatrixAt(i, dm); }
    fogIM.instanceMatrix.needsUpdate = true;
    // капли
    const dr = cl(q.drops ?? 1);
    for (let i = 0; i < ND; i++) { const d = dP[i]; const u = ((t * d.sp + d.h) % 1 + 1) % 1; let y = d.y, r = 0;
      if (u < 0.7) r = lerp(0.025, 0.11, sm(u / 0.7)); else { r = 0.11; y = lerp(d.y, 1.9, ((u - 0.7) / 0.3) ** 2); }
      r *= dr * (y < 1.95 ? 0 : 1); dm.compose(dv.set(d.x, y, 0.06), dq.identity(), ds.set(r, r * 1.15, r)); dropIM.setMatrixAt(i, dm); }
    dropIM.instanceMatrix.needsUpdate = true;
    const gw = cl(q.gut ?? 1); gutW.visible = gw > 0.01; gutW.position.y = 1.67 + 0.1 * gw; gutW.scale.y = Math.max(0.05, gw);
    windA.visible = (q.wind ?? 0) > 0.01; windA.scale.set(Math.max(0.01, sm(q.wind ?? 0)), Math.max(0.01, sm(q.wind ?? 0)), 1); windA.position.z = -13 + ((t * 1.5) % 3);
    const me = sm(q.meas ?? 0); measG.visible = me > 0.01; measG.scale.set(Math.max(0.01, me), Math.max(0.01, me), 1);
    // стрелки по трубе
    const pf = cl(q.pipe ?? 0);
    for (let i = 0; i < NC; i++) { const u = ((i / NC + t * 0.02) % 1 + 1) % 1; pCurve.getPointAt(u, dv); pCurve.getTangentAt(u, ds); dq.setFromUnitVectors(up, ds);
      const sc = pf * sm(u / 0.02) * (1 - sm((u - 0.97) / 0.03)); chev[i].position.set(dv.x, dv.y + 0.5, dv.z); chev[i].quaternion.copy(dq); chev[i].scale.setScalar(Math.max(0.001, sc)); chev[i].visible = sc > 0.01; }
    const tk = cl(q.tank ?? 0.5); tW.position.y = TY + 0.7 + 2.5 * tk; tW.visible = tk > 0.02;
    const mn = q.many ?? 0; many.forEach((g) => { const v = sm(mn * 25 - g.userData.k); g.visible = v > 0.01; g.scale.set(1, Math.max(0.01, v), 1); });
    const tr = q.truck ?? -1; truck.visible = tr >= 0; if (tr >= 0) { const u = sm(cl(tr)); rCurve.getPointAt(u, dv); rCurve.getTangentAt(u, ds);
      truck.position.set(dv.x, S(dv.x, dv.z) + 0.05, dv.z); truck.rotation.y = Math.atan2(ds.x, ds.z); }
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
