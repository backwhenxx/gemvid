// @ts-nocheck
// Мир «Загнутый кончик крыла» (24.12, Ф1 «цифра из ничего»). 1 ед. = 2 м (город: 1 ед. = 40 м).
// Самолёт носом к −z; крыло — живая сетка: e — длина прибавки (0 нет, 1 законцовка, 2.4 длинное крыло), b — загиб вверх 0..1.
// Три места, переключаются только на склейках: loc 0 — небо, 1 — перрон, 2 — поле с кубом керосина, 3 — город с башней.
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeKit, hills, rnd, sm, lerp, vnoise} from '../kit';

export const NEAR = 1;
export const SKYFOLLOW = true;
const G0 = -2.12; // уровень перрона
const X0 = 0.7, XT = 8.55, LT = 1.4;
const wy = (x) => -0.5 + 0.1 * x;
const le = (x) => -2.7 + 0.52 * x;
const ch = (x) => (x < 3 ? lerp(4.1, 2.5, (x - X0) / (3 - X0)) : lerp(2.5, 0.95, (x - 3) / (XT - 3)));
// сечения законцовки: [x, y, угол, передняя кромка z, хорда]
const NT = 12;
export function tipSecs(e, b) {
  const L = Math.max(0.02, LT * e), R = []; let x = XT, y = wy(XT);
  for (let i = 0; i <= NT; i++) {
    const u = i / NT, ph = 0.1 + b * 1.36 * sm(u / 0.5);
    if (i) { x += Math.cos(ph) * L / NT; y += Math.sin(ph) * L / NT; }
    const c = lerp(0.95, b > 0 ? lerp(0.95 - 0.16 * e, 0.42, b) : 0.95 - 0.16 * e, u);
    R.push([x, y, ph, le(XT) + u * L * lerp(0.52, 0.78, b), Math.max(0.3, c)]);
  }
  return R;
}
export const tipAt = (e, b) => { const s = tipSecs(e, b)[NT]; return [s[0], s[1], s[3] + s[4] * 0.8]; };
const RING = [[0, 0], [0.06, 0.55], [0.3, 1], [0.65, 0.6], [1, 0.05], [0.65, -0.3], [0.3, -0.5], [0.06, -0.4]];
const secPts = (s, sx, th = 0.075) => RING.map(([c, h]) => { const t = h * th * s[4]; return [sx * (s[0] - Math.sin(s[2]) * t), s[1] + Math.cos(s[2]) * t, s[3] + c * s[4]]; });
function fillLoft(arr, secs, sx) {
  let k = 0; const n = RING.length, put = (p) => { arr[k++] = p[0]; arr[k++] = p[1]; arr[k++] = p[2]; };
  const A = secs.map((s) => secPts(s, sx));
  const tri = (a, b, c) => { put(a); if (sx > 0) { put(b); put(c); } else { put(c); put(b); } };
  for (let i = 0; i < A.length - 1; i++) for (let j = 0; j < n; j++) { const a = A[i][j], b = A[i][(j + 1) % n], c = A[i + 1][j], d = A[i + 1][(j + 1) % n]; tri(a, b, c); tri(b, d, c); }
  const E = A[A.length - 1]; for (let j = 1; j < n - 1; j++) tri(E[0], E[j], E[j + 1]);
  return k;
}
export const loftGeo = (secs, sx) => { const n = RING.length, a = new Float32Array(((secs.length - 1) * n * 2 + n - 2) * 9); fillLoft(a, secs, sx); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.computeVertexNormals(); return g; };
export const mainSecs = () => { const R = []; for (let i = 0; i <= 9; i++) { const x = lerp(X0, XT, i / 9); R.push([x, wy(x), 0.1, le(x), ch(x)]); } return R; };

const TP = tipAt(1, 1);
export const T = {
  tip: [TP[0], TP[1] - 0.35, TP[2] - 0.2], tipMid: [9.35, 0.95, 2.4], under: [5.2, -1.5, 1.1], over: [5.2, 1.35, 1.1], edge: [8.7, 0.4, 2.4],
  vort: [9.0, 0.7, 9], cessna: [9.0, 0.6, 19], engine: [2.9, -0.95, -2.2], line: [9, G0 + 0.1, 8], gate: [0, G0 + 0.1, 11.6], nb: [12, 0.35, 2.2],
  bigcube: [1.5, 6.5, -12.7], small: [7.5, 0.2, 13.9], tower: [-4.2, 3.2, -1], cube: [4.7, 3.6, 4.3],
};
export const ORBITS = {
  hook: {c: [8.9, 0.7, 2.6], r: [9.5, 9], h: [2.4, 2.6], a: [112, 32], fov: 42},
  mid: {c: [8.9, 0.7, 2.6], r: [9.5, 9], h: [3.4, 2.6], a: [118, 25], fov: 42},
  fin: {c: [1.9, 2.0, 0], r: [40, 36], h: [7, 5], a: [8, -26], fov: 46},
  loop: {c: [8.9, 0.7, 2.6], r: [10, 9.5], h: [3.2, 2.4], a: [15, 112], fov: 42},
};
export const CAMS = {
  hook2: {pos: [19, 9.5, 29], look: [2.6, -0.4, 0], fov: 46},
  wide: {pos: [18, 6.5, 20], look: [4.6, 0, 0.5], fov: 44},
  near: {pos: [13.4, 2.6, 9.0], look: [8.7, 0.7, 2.2], fov: 42},
  press: {pos: [12.5, 1.2, 14], look: [4.9, -0.1, 0.6], fov: 40},
  tip: {pos: [12.2, 1.5, 8.6], look: [8.5, 0.35, 2.6], fov: 40},
  swirl: {pos: [13.2, 3.4, 17.5], look: [8.4, 0.3, 4.5], fov: 42},
  behind: {pos: [12.5, 4.6, 33], look: [7.0, 0.2, 9], fov: 42},
  behind2: {pos: [11.8, 3.4, 30], look: [7.4, 0, 9], fov: 42},
  engine: {pos: [12.5, 1.6, 18], look: [5.2, -0.4, 0], fov: 42},
  longw: {pos: [16.5, 9.5, 24], look: [6.6, 0, 1.5], fov: 46},
  gateTop: {pos: [2.2, 42, 34], look: [2.2, -1, 1.5], fov: 42},
  gateHit: {pos: [10.5, 9.5, 17], look: [10.2, -0.4, 1.5], fov: 42},
  fold: {pos: [15.2, 3.2, 12.5], look: [9.0, 0.6, 2], fov: 40},
  ruler: {pos: [12.8, 2.0, 9.6], look: [9.1, 0.7, 2.5], fov: 40},
  weak: {pos: [13.5, 3.0, 12.5], look: [8.8, 0.8, 3.2], fov: 40},
  fuel: {pos: [15, 13, 43], look: [1.2, 2.2, -5], fov: 42},
  fuel2: {pos: [16, 7, 36], look: [4.0, 1.2, 0], fov: 42},
  fleet: {pos: [9, 7.5, 27], look: [2.5, -0.5, -4], fov: 46},
  fleet2: {pos: [6, 15, 38], look: [2, -2, -22], fov: 50},
  fleet3: {pos: [5, 19, 44], look: [1.5, -3, -26], fov: 50},
  city: {pos: [6, 7, 38], look: [1.9, 1.6, 0], fov: 46},
  city2: {pos: [8, 9, 40], look: [1.9, 2.0, 0], fov: 46},
  window: {pos: [2.0, 1.15, -0.8], look: [9.3, 0.62, 2.6], fov: 46},
  window2: {pos: [4.4, 1.7, -0.2], look: [9.3, 0.85, 2.6], fov: 44},
  window3: {pos: [3.6, 1.9, 0.8], look: [9.3, 0.8, 2.6], fov: 44},
  press2: {pos: [13.4, 1.0, 13], look: [5.2, -0.1, 0.6], fov: 40},
  gateTop0: {pos: [2.2, 47, 39], look: [2.2, -1, 1.5], fov: 42},
  midEnd: {pos: [12.70, 3.3, 10.76], look: [8.9, 0.7, 2.6], fov: 42},
  fuel0: {pos: [13, 15, 47], look: [1.2, 2.6, -5], fov: 42},
  finStart: {pos: [7.47, 9, 39.61], look: [1.9, 2.0, 0], fov: 46},
  cover: {pos: [14, 3.4, 13], look: [8.2, 0.9, 2], fov: 42},
};

// поля сверху: лоскуты без мелких полос
function fieldsTex() {
  const n = 1024, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), r = rnd(77);
  const col = ['#9cc46c', '#b5cf78', '#d9cf86', '#86b163', '#c7b978', '#a5c983', '#7da760', '#e3d79a'];
  g.fillStyle = '#94bd68'; g.fillRect(0, 0, n, n);
  const X = [0, 170, 300, 480, 610, 800, 920, 1024];
  for (let i = 0; i < X.length - 1; i++) { let y = 0; while (y < n) { let h = 90 + r() * 170; if (n - y - h < 70) h = n - y; g.fillStyle = col[Math.floor(r() * col.length)]; g.fillRect(X[i], y, X[i + 1] - X[i], h); y += h; } }
  g.strokeStyle = '#6f9a5a'; g.lineWidth = 7; for (const x of X) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, n); g.stroke(); }
  g.strokeStyle = '#efe6cc'; g.lineWidth = 12; g.beginPath(); g.moveTo(390, 0); g.bezierCurveTo(300, 340, 520, 680, 390, 1024); g.stroke();
  g.strokeStyle = '#6fb6dc'; g.lineWidth = 34; g.beginPath(); g.moveTo(720, 0); g.bezierCurveTo(860, 300, 600, 720, 720, 1024); g.stroke();
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(8, 8); return t;
}
const facadeTex = (nx, ny, wall, win) => { const c = document.createElement('canvas'); c.width = nx * 32; c.height = ny * 32; const g = c.getContext('2d'); g.fillStyle = wall; g.fillRect(0, 0, c.width, c.height); g.fillStyle = win; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) g.fillRect(i * 32 + 9, j * 32 + 7, 14, 19); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

export function build(scene, sky) {
  const K = makeKit(scene, {body: '#fbfaf6', wingC: '#dfe4ea', tipC: '#e2482f', tailC: '#e2482f', belly: '#cfd6dd', eng: '#e2482f', engIn: '#3b414c', win: '#3a4a63', apron: '#bdbab2', line: '#ffcf33', grassA: '#8fbd60', kero: '#f2a838', keroTop: '#ffc766', frame: '#5d6472', iron: '#8d6a50', cess: '#3f8fc4', term: '#e8e3d8', termG: '#6fa3c4', river: '#5fb0dc', press: '#f07a2c', weak: '#4f8fe8', air: '#ffffff', slab: '#ff7a2a'});
  const {add, box, cyl, blob, tree, fir, cloud, M} = K;
  const grp = (p = scene) => { const g = new THREE.Group(); p.add(g); return g; };
  const airG = grp(), apG = grp(), nbG = grp(), fuG = grp(), ciG = grp();

  // ── самолёт
  const fusPts = [[0.02, -9.9], [0.32, -9.65], [0.62, -9.1], [0.86, -8.2], [0.95, -7.0], [0.95, 4.2], [0.84, 6.0], [0.6, 7.8], [0.32, 9.2], [0.1, 9.85], [0.01, 9.9]];
  const fusGeo = () => { const g = new THREE.LatheGeometry(fusPts.map(([r, z]) => new THREE.Vector2(r, z)), 20); g.rotateX(Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (z > 4.2) p.setY(i, p.getY(i) + 0.55 * sm((z - 4.2) / 5.7)); if (z < -8) p.setY(i, p.getY(i) - 0.22 * sm((-z - 8) / 1.9)); } g.computeVertexNormals(); return g; };
  const finGeo = () => { const s = new THREE.Shape(); s.moveTo(5.7, 0.85); s.lineTo(8.6, 4.3); s.lineTo(9.75, 4.3); s.lineTo(9.25, 0.85); s.closePath(); const g = new THREE.ExtrudeGeometry(s, {depth: 0.16, bevelEnabled: false}); g.translate(0, 0, -0.08); g.rotateY(-Math.PI / 2); return g; };
  const stabGeo = (sx) => loftGeo([0, 1].map((u) => [lerp(0.3, 3.6, u), lerp(0.62, 0.95, u), 0.1, lerp(7.3, 9.1, u), lerp(1.9, 0.75, u)]), sx);
  const engGeo = (x) => { const g = new THREE.LatheGeometry([[0.36, -1.0], [0.46, -0.98], [0.52, -0.6], [0.5, 0.3], [0.36, 1.0], [0.3, 1.0]].map(([r, z]) => new THREE.Vector2(r, z)), 16); g.rotateX(Math.PI / 2); g.translate(x, -0.95, -2.35); return g; };
  const plane = grp(); const MD = (role) => M(role, {side: THREE.DoubleSide});
  const addPlane = (parent, tips) => {
    add(fusGeo(), 'body', 0, 0, 0, {parent, mat: {smooth: true}});
    add(finGeo(), 'tailC', 0, 0, 0, {parent}); for (const s of [-1, 1]) add(stabGeo(s), 'wingC', 0, 0, 0, {parent, material: MD('wingC')});
    for (const s of [-1, 1]) {
      add(engGeo(s * 2.9), 'eng', 0, 0, 0, {parent, mat: {smooth: true, side: THREE.DoubleSide}}); add(new THREE.CircleGeometry(0.4, 16), 'engIn', s * 2.9, -0.95, -3.0, {parent, rot: [0, Math.PI, 0], cast: false});
      add(new THREE.CircleGeometry(0.33, 16), 'engIn', s * 2.9, -0.95, -1.45, {parent, cast: false}); box(0.14, 0.5, 1.5, 'wingC', s * 2.9, -0.45, -1.35, {parent});
      add(loftGeo(mainSecs(), s), 'wingC', 0, 0, 0, {parent, material: MD('wingC')});
      if (tips) add(loftGeo(tipSecs(1, 1), s), 'tipC', 0, 0, 0, {parent, material: MD('tipC')});
      // иллюминаторы — выступают на 3 см-ед.
      for (let i = 0; i < 26; i++) box(0.06, 0.2, 0.15, 'win', s * 0.93, 0.24, -6.6 + i * 0.42, {parent, r: 0.02, cast: false});
      const cw = box(0.06, 0.24, 0.55, 'win', s * 0.48, 0.42, -8.92, {parent, r: 0.02, cast: false}); cw.rotation.set(0, s * 0.62, s * 0.5);
    }
    const nw = box(0.5, 0.2, 0.06, 'win', 0, 0.46, -9.1, {parent, r: 0.02, cast: false}); nw.rotation.x = 0.75;
    box(1.5, 0.5, 4.4, 'belly', 0, -0.68, -0.6, {parent, r: 0.2});
  };
  addPlane(plane, false);
  const tipM = [1, -1].map((s) => { const m = add(loftGeo(tipSecs(1, 1), s), 'tipC', 0, 0, 0, {parent: plane, material: MD('tipC')}); m.frustumCulled = false; return m; });
  const setTip = (e, b) => { const S = tipSecs(e, b); tipM.forEach((m, i) => { fillLoft(m.geometry.attributes.position.array, S, i ? -1 : 1); m.geometry.attributes.position.needsUpdate = true; m.geometry.computeVertexNormals(); }); };
  const gear = grp(plane);
  for (const [x, z] of [[-1.35, 0.9], [1.35, 0.9], [0, -7.4]]) { cyl(0.07, 0.07, 1.0, 'metal', x, -1.3, z, {parent: gear, seg: 8}); for (const s of [-1, 1]) cyl(0.32, 0.32, 0.18, 'tyre', x + s * 0.2, G0 + 0.35, z, {parent: gear, seg: 14, rot: [0, 0, Math.PI / 2]}); }

  // ── небо: поля внизу и облака навстречу
  const ftex = fieldsTex(); const fm = new THREE.MeshStandardMaterial({map: ftex, roughness: 1});
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), fm); m.rotation.x = -Math.PI / 2; m.position.y = -48; airG.add(m); }
  const CL = [[-26, -13, 0, 2.0], [24, -15, 25, 2.4], [-34, 5, 60, 2.6], [38, 8, 85, 2.8], [6, -20, 70, 2.6], [-14, -22, 110, 3.0], [30, -9, 130, 1.9], [-42, -4, 150, 3.0], [-20, -16, 175, 2.0], [16, -24, 190, 2.4], [52, 2, 45, 3.2], [-54, 12, 20, 3.4]];
  const clouds = CL.map(([x, y, z, s], i) => ({g: cloud(airG, x, y, 0, s, 40 + i), z}));

  // вихри с концов крыла: пять прядей, крутятся
  const vMat = new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false}); const vCol = new THREE.Color();
  const helix = (i, sx) => {
    const L = 34, pts = []; for (let k = 0; k <= 150; k++) { const z = L * k / 150, r = 0.1 + 0.95 * (1 - Math.exp(-z / 4.5)), a = i * Math.PI * 2 / 5 + sx * z * 1.25; pts.push(new THREE.Vector3(r * Math.cos(a), r * Math.sin(a), z)); }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 300, 0.055, 5); const p = g.attributes.position, c = new Float32Array(p.count * 4);
    for (let k = 0; k < p.count; k++) { const z = p.getZ(k); c[k * 4] = c[k * 4 + 1] = c[k * 4 + 2] = 1; c[k * 4 + 3] = Math.min(1, z / 0.5) * (1 - sm((z - 14) / 19)); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 4)); return g;
  };
  const vort = [1, -1].map((sx) => { const g = grp(); for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(helix(i, sx), vMat); m.renderOrder = 6; m.frustumCulled = false; g.add(m); } return g; });

  // давление: стрелки снизу (сильные) и сверху (слабые)
  const arrow = (role, L, r) => { const g = grp(); cyl(r, r, L * 0.6, role, 0, L * 0.3, 0, {parent: g, seg: 10, cast: false}); add(new THREE.ConeGeometry(r * 2.4, L * 0.4, 12), role, 0, L * 0.8, 0, {parent: g, cast: false}); return g; };
  const PA = []; for (const s of [-1, 1]) for (const x of [2.0, 4.1, 5.9, 7.5]) { const z = le(x) + ch(x) * 0.45; const a = arrow('press', 1.5, 0.17); a.position.set(s * x, wy(x) - 0.2, z); PA.push({g: a, up: 1, x, z}); const b = arrow('weak', 0.75, 0.1); b.rotation.x = Math.PI; b.position.set(s * x, wy(x) + 0.3, z); PA.push({g: b, up: 0, x, z}); }

  // воздух, который перетекает через край
  const NB = 60, beads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 10, 8), new THREE.MeshBasicMaterial({color: '#ff8a34'}), NB); beads.frustumCulled = false; scene.add(beads);
  const dm = new THREE.Object3D();
  // большая гнутая стрелка вокруг края
  const curl = grp(); { const pts = []; for (let i = 0; i <= 20; i++) { const a = lerp(-2.2, 1.75, i / 20); pts.push([0.85 * Math.cos(a), 0.62 * Math.sin(a), 0]); } K.tube(pts, 0.075, 'press', {parent: curl, n: 40, rs: 8, cast: false}); add(new THREE.ConeGeometry(0.21, 0.46, 12), 'press', -0.33, 0.6, 0, {parent: curl, rot: [0, 0, Math.PI / 2 + 0.18], cast: false}); }

  // маленький самолёт, попавший в вихрь
  const ce = grp(); { const f = (r0, r1, h, z) => cyl(r0, r1, h, 'cess', 0, 0, z, {parent: ce, seg: 10, rot: [Math.PI / 2, 0, 0]}); f(0.13, 0.42, 2.2, 1.1); f(0.42, 0.36, 1.3, -0.65); add(new THREE.SphereGeometry(0.36, 10, 8), 'cess', 0, 0, -1.3, {parent: ce}); box(0.66, 0.42, 1.0, 'win', 0, 0.36, -0.15, {parent: ce, r: 0.12}); box(5.4, 0.1, 0.78, 'white', 0, 0.64, -0.2, {parent: ce, r: 0.04}); for (const s of [-1, 1]) { box(0.7, 0.12, 0.8, 'line', s * 2.36, 0.64, -0.2, {parent: ce, r: 0.04}); K.tube([[s * 0.3, -0.25, -0.2], [s * 1.5, 0.6, -0.2]], 0.035, 'white', {parent: ce, n: 2}); } box(1.9, 0.07, 0.5, 'white', 0, 0.1, 2.0, {parent: ce, r: 0.03}); box(0.08, 0.85, 0.55, 'line', 0, 0.45, 2.05, {parent: ce, r: 0.03}); }
  const prop = box(1.35, 0.11, 0.05, 'dark', 0, 0, -1.7, {parent: ce, r: 0.02});

  // флот: одинаковые самолёты до горизонта
  const flGeo = (() => { const L = []; const P = (g, hex) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k); const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); L.push(g); };
    P(fusGeo(), '#fbfaf6'); P(finGeo(), '#e2482f'); for (const s of [-1, 1]) { P(stabGeo(s), '#dfe4ea'); P(loftGeo(mainSecs(), s), '#dfe4ea'); P(loftGeo(tipSecs(1, 1), s), '#e2482f'); P(engGeo(s * 2.9), '#e2482f'); } const g = mergeGeometries(L); g.computeVertexNormals(); return g; })();
  const FL = []; for (let j = 0; j < 9; j++) for (let i = -5; i <= 5; i++) { if (j === 0 && i === 0) continue; const odd = j % 2; FL.push([i * 21 + odd * 10.5, -4.5 * j * 0.55 - 1.2 * Math.abs(i), -j * 19]); }
  const fleet = new THREE.InstancedMesh(flGeo, new THREE.MeshStandardMaterial({vertexColors: true, roughness: 1, flatShading: true, side: THREE.DoubleSide}), FL.length); fleet.frustumCulled = false; airG.add(fleet);

  // ── перрон / поле
  const land = grp(); { const m = add(new THREE.PlaneGeometry(420, 300), 'grassA', 0, G0 - 0.4, -40, {parent: land, cast: false, rot: [-Math.PI / 2, 0, 0]}); m.receiveShadow = true; }
  box(76, 0.4, 50, 'apron', 0, G0 - 0.2, 2, {parent: land, cast: false, r: 0.02});
  { const K2 = {...K, add: (g, r, x, y, z, o = {}) => add(g, r, x, y, z, {...o, parent: land})};
    hills(K2, 'hillMid', -52, -100, (x, z) => G0 - 1 + 8 * sm((-z - 52) / 30) * (0.6 + 0.4 * Math.sin(x * 0.06 + 0.8)) + vnoise(x * 0.12, 0, z * 0.12), 3); hills(K2, 'hillFar', -96, -170, (x, z) => 3 + 15 * sm((-z - 96) / 60) * (0.55 + 0.45 * Math.sin(x * 0.04 + 2.5)), 6);
    const r = rnd(5); for (let i = 0; i < 26; i++) add(blob(1.5 + r(), i * 3, 0.2, 1.4, 1, 1.1, 1, 1), i % 2 ? 'leaf' : 'leafDark', -58 + i * 4.6 + r() * 2, G0 + 0.9, -40 - r() * 9, {parent: land}); }
  const yl = [1, -1].map((s) => add(new THREE.BoxGeometry(0.28, 0.1, 21), 'line', s * 9, G0 + 0.06, 1, {parent: apG, material: new THREE.MeshStandardMaterial({color: '#ffcf33', roughness: 1, emissive: '#ffcf33', emissiveIntensity: 0.25}), cast: false}));
  box(0.2, 0.08, 14, 'line', 0, G0 + 0.05, 4, {parent: apG, cast: false, r: 0.01});
  const tape = add(new THREE.BoxGeometry(17.7, 0.12, 0.5), 'line', 0, G0 + 0.08, 11.6, {parent: apG, cast: false});
  for (const s of [-1, 1]) box(0.3, 0.9, 0.7, 'dark', s * 9, G0 + 0.45, 11.6, {parent: apG});
  // аэровокзал и телетрапы
  { const tm = facadeTex(40, 3, '#e8e3d8', '#6fa3c4'); const m = add(new THREE.BoxGeometry(74, 6.4, 9), 'term', 0, G0 + 3.2, -21, {parent: apG, material: new THREE.MeshStandardMaterial({map: tm, roughness: 1})}); m.receiveShadow = true; box(76, 0.5, 11, 'roof', 0, G0 + 6.7, -21, {parent: apG, r: 0.1});
    for (const x of [-20.6, 0, 20.6]) { box(1.5, 1.6, 9.4, 'term', x - 3.3, 0.5, -12.2, {parent: apG, r: 0.1}); box(3.0, 1.6, 1.5, 'term', x - 2.5, 0.5, -7.3, {parent: apG, r: 0.1}); box(0.05, 0.6, 8.6, 'termG', x - 2.52, 0.65, -12.4, {parent: apG, r: 0.01, cast: false}); cyl(0.2, 0.25, 2.4, 'metal', x - 3.3, G0 + 1.1, -9, {parent: apG}); } }
  for (const x of [-20.6, 20.6]) { const g = grp(nbG); g.position.x = x; addPlane(g, true); for (const [a, z] of [[-1.35, 0.9], [1.35, 0.9], [0, -7.4]]) { cyl(0.07, 0.07, 1.0, 'metal', a, -1.3, z, {parent: g}); for (const s of [-1, 1]) cyl(0.32, 0.32, 0.18, 'tyre', a + s * 0.2, G0 + 0.35, z, {parent: g, seg: 14, rot: [0, 0, Math.PI / 2]}); } }
  // тягач и тележки
  { const v = (x, z, c) => { box(0.9, 0.5, 1.7, c, x, G0 + 0.5, z, {parent: apG, r: 0.08}); box(0.8, 0.45, 0.7, 'win', x, G0 + 0.95, z - 0.3, {parent: apG, r: 0.08}); for (const a of [-1, 1]) for (const b of [-0.55, 0.55]) cyl(0.2, 0.2, 0.14, 'tyre', x + a * 0.45, G0 + 0.2, z + b, {parent: apG, seg: 10, rot: [0, 0, Math.PI / 2]}); }; v(4.4, 8.4, 'line'); v(-5.5, 7, 'cess'); v(10.4, 14, 'cess'); }
  // линейка у законцовки (2,5 м = 1,25 ед.)
  const rul = grp(); box(0.12, 1.26, 0.12, 'line', 9.75, 1.03, 3.55, {parent: rul, r: 0.01, cast: false}); for (const y of [0.4, 1.66]) box(0.6, 0.05, 0.12, 'line', 9.65, y, 3.55, {parent: rul, r: 0.01, cast: false}); rul.position.y = 0;

  // ── куб керосина: год одного самолёта (10 млн л → ребро 21,5 м), 4 % сверху отделяются
  const Q = 10.77, CZ = -18, CX = 1.5;
  const frameBox = (parent, x, y0, z, a, h, r) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(r, h, r, 'frame', x + sx * (a / 2 + r / 2), y0 + h / 2, z + sz * (a / 2 + r / 2), {parent, r: 0.01}); for (const y of [y0 + h]) { for (const s of [-1, 1]) { box(a + 2 * r, r, r, 'frame', x, y, z + s * (a / 2 + r / 2), {parent, r: 0.01}); box(r, r, a + 2 * r, 'frame', x + s * (a / 2 + r / 2), y, z, {parent, r: 0.01}); } } };
  frameBox(fuG, CX, G0, CZ, Q, Q + 0.3, 0.2);
  // керосин: светлее к верху и к одному углу, чтобы куб не был плоским пятном
  const kTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, '#ffd27a'); l.addColorStop(0.12, '#f9b548'); l.addColorStop(1, '#d97f1e'); g.fillStyle = l; g.fillRect(0, 0, 64, 256); const w = g.createLinearGradient(0, 0, 64, 0); w.addColorStop(0, 'rgba(255,240,200,0.28)'); w.addColorStop(0.4, 'rgba(255,240,200,0)'); w.addColorStop(1, 'rgba(120,50,0,0.16)'); g.fillStyle = w; g.fillRect(0, 0, 64, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const kMat = new THREE.MeshStandardMaterial({map: kTex, roughness: 0.5, emissive: '#e08a20', emissiveIntensity: 0.12});
  const liq = add(new THREE.BoxGeometry(Q - 0.06, 1, Q - 0.06), 'kero', CX, G0, CZ, {parent: fuG, material: kMat});
  const slab = add(new THREE.BoxGeometry(1, 1, 1), 'slab', 0, 0, 0, {parent: fuG, mat: {emissive: 1, ei: 0.3}});

  // ── город: 1 ед. = 40 м
  add(new THREE.PlaneGeometry(420, 300), 'grassA', 0, G0 - 0.02, -40, {parent: ciG, cast: false, rot: [-Math.PI / 2, 0, 0]});
  { const m = add(new THREE.PlaneGeometry(300, 4.2), 'river', 0, G0 + 0.12, 12.5, {parent: ciG, cast: false, rot: [-Math.PI / 2, 0, 0], mat: {smooth: true}}); m.renderOrder = 1; for (const z of [10.3, 14.7]) box(300, 0.35, 0.25, 'stone', 0, G0 + 0.1, z, {parent: ciG, cast: false, r: 0.02}); }
  box(3.2, 0.1, 26, 'sand', -4.2, G0 + 0.05, -15, {parent: ciG, cast: false, r: 0.02}); box(16, 0.1, 9.6, 'stone', 3.2, G0 + 0.08, 0, {parent: ciG, cast: false, r: 0.02});
  { const TX = [facadeTex(8, 4, '#efe3c8', '#6b7890'), facadeTex(6, 4, '#e6d6b6', '#5f6d86'), facadeTex(10, 4, '#f3ead6', '#74819a')].map((t) => new THREE.MeshStandardMaterial({map: t, roughness: 1})); const r = rnd(21);
    for (let j = 0; j < 9; j++) for (let i = 0; i < 21; i++) { const x = -42 + i * 4.2, z = -13 - j * 4.4; if (Math.abs(x + 4.2) < 3.4 && j < 5) continue; const w = 2.7 + r() * 0.7, d = 2.4 + r() * 0.8, h = 0.55 + r() * 0.3; add(new THREE.BoxGeometry(w, h, d), 'wall', x, G0 + h / 2, z, {parent: ciG, material: TX[(i + j) % 3]}); const rf = add(new THREE.CylinderGeometry(0.62, 0.74, 0.28, 4, 1), 'frame', x, G0 + h + 0.14, z, {parent: ciG}); rf.geometry.rotateY(Math.PI / 4); rf.scale.set(w * 0.95, 1, d * 0.95); }
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) add(blob(0.42, i + 7, 0.2, 1.4), i % 2 ? 'leaf' : 'leaf2', -4.2 + s * 2.2, G0 + 0.4, -4.5 - i * 1.7, {parent: ciG});
    for (let i = 0; i < 34; i++) add(blob(0.36 + r() * 0.12, i + 90, 0.2, 1.4), i % 3 ? 'leaf' : 'leafDark', -26 + i * 1.6, G0 + 0.36, 8.7 + r() * 0.7, {parent: ciG}); }
  // ближний берег: дорожка, аллеи, катер на реке
  box(300, 0.08, 1.1, 'sand', 0, G0 + 0.05, 18.6, {parent: ciG, cast: false, r: 0.02}); box(1.0, 0.08, 16, 'sand', 1.5, G0 + 0.07, 27, {parent: ciG, cast: false, r: 0.02});
  for (let i = 0; i < 22; i++) { add(blob(0.44, i + 200, 0.2, 1.4), i % 2 ? 'leaf' : 'leaf2', -16 + i * 1.65, G0 + 0.42, 16.6, {parent: ciG}); if (Math.abs(-16 + i * 1.65 - 1.5) > 1.2) add(blob(0.5, i + 240, 0.2, 1.4), i % 3 ? 'leafDark' : 'leaf', -16 + i * 1.65, G0 + 0.46, 20.6 + (i % 2) * 1.5, {parent: ciG}); }
  { const g = grp(ciG); g.position.set(-1.5, G0 + 0.3, 12.6); box(2.2, 0.26, 0.55, 'white', 0, 0, 0, {parent: g, r: 0.1}); box(1.3, 0.24, 0.42, 'win', -0.1, 0.24, 0, {parent: g, r: 0.06}); }
  // башня 330 м = 8,25 ед.
  { const X = -4.2, Z = 0, prof = (y) => 1.56 * Math.pow(1 - y / 8.6, 2.7) + 0.08; const LV = [0, 0.5, 1.0, 1.45, 2.1, 2.9, 3.9, 5.0, 6.1, 7.1];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.tube(LV.map((y) => [X + sx * prof(y), G0 + y, Z + sz * prof(y)]), 0.15, 'iron', {parent: ciG, n: 40, rs: 4});
    for (let i = 2; i < LV.length; i++) { const y = LV[i], a = prof(y); for (const s of [-1, 1]) { box(2 * a, 0.09, 0.09, 'iron', X, G0 + y, Z + s * a, {parent: ciG, r: 0.01}); box(0.09, 0.09, 2 * a, 'iron', X + s * a, G0 + y, Z, {parent: ciG, r: 0.01}); }
      if (i < LV.length - 1) { const y2 = LV[i + 1], b = prof(y2); for (const s of [-1, 1]) for (const d of [-1, 1]) { K.tube([[X - d * a, G0 + y, Z + s * a], [X + d * b, G0 + y2, Z + s * b]], 0.04, 'iron', {parent: ciG, n: 1, rs: 4}); K.tube([[X + s * a, G0 + y, Z - d * a], [X + s * b, G0 + y2, Z + d * b]], 0.04, 'iron', {parent: ciG, n: 1, rs: 4}); } } }
    box(2.3, 0.2, 2.3, 'iron', X, G0 + 1.45, Z, {parent: ciG}); box(1.35, 0.17, 1.35, 'iron', X, G0 + 2.9, Z, {parent: ciG}); box(0.5, 0.2, 0.5, 'iron', X, G0 + 7.1, Z, {parent: ciG}); cyl(0.03, 0.1, 1.05, 'iron', X, G0 + 7.72, Z, {parent: ciG});
    for (const s of [-1, 1]) { const arc = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; arc.push([X - 1.05 * Math.cos(a), G0 + 0.15 + 1.0 * Math.sin(a), Z + s * 1.22]); } K.tube(arc, 0.06, 'iron', {parent: ciG, n: 24, rs: 5}); } }
  const CQ = 8.4; frameBox(ciG, 4.7, G0 + 0.13, 0, CQ, CQ + 0.1, 0.14);
  const cl = add(new THREE.BoxGeometry(CQ - 0.06, 1, CQ - 0.06), 'kero', 4.7, G0, 0, {parent: ciG, material: kMat});
  const mini = new THREE.Mesh(flGeo, fleet.material); mini.scale.setScalar(0.055); ciG.add(mini);
  const ciCl = [cloud(ciG, -22, 14, -50, 2.4, 71), cloud(ciG, 16, 17, -60, 2.8, 72), cloud(ciG, 38, 13, -45, 2.0, 73)];

  const wrap = (a, n) => ((a % n) + n) % n;
  const animate = (q) => {
    const t = q.t, loc = Math.round(q.loc ?? 0), e = q.e ?? 1, b = q.b ?? 1, v = q.v ?? 0, air = loc === 0;
    airG.visible = air; apG.visible = nbG.visible = loc === 1; fuG.visible = loc === 2; land.visible = loc === 1 || loc === 2; ciG.visible = loc === 3; plane.visible = loc !== 3; gear.visible = !air;
    setTip(e, b);
    // чистое голубое небо и дальняя дымка (на закате blue → 0)
    { const k = q.blue ?? 1, U = sky.children[0].material.uniforms; U.top.value.lerp(vCol.set('#3585d6'), k); U.mid.value.lerp(vCol.set('#7dbbec'), k); U.low.value.lerp(vCol.set('#cfe6f5'), k); scene.fog.color.lerp(vCol.set('#cfe6f5'), k); scene.fog.near = air ? 70 : 50; scene.fog.far = air ? 430 : 260; }
    ftex.offset.set(0, wrap(t * 0.08, 1));
    clouds.forEach(({g, z}) => { const u = wrap(z + t * 9, 210); g.position.z = -150 + u; g.scale.setScalar(Math.max(0.001, sm(u / 25) * sm((210 - u) / 25))); });
    const tp = tipAt(e, b);
    vort.forEach((g, i) => { const s = i ? -1 : 1; g.visible = air && v > 0.01; g.position.set(s * tp[0], tp[1], tp[2]); const k = lerp(0.18, 1, v); g.scale.set(k, k, 1); g.rotation.z = s * t * 5; });
    vMat.opacity = Math.min(1, v * 1.6) * 0.92; vMat.color.set('#ffffff').lerp(vCol.set('#ff8a2a'), q.hot ?? 0);
    const pr = q.pr ?? 0; PA.forEach(({g, up, x, z}, i) => { g.visible = air && pr > 0.01; g.scale.setScalar(Math.max(0.001, pr)); const k = 0.12 * Math.sin(t * 5 + i); g.position.y = up ? wy(x) - 0.25 - 1.5 * pr + k : wy(x) + 0.35 + 0.75 * pr - k * 0.5; });
    // перетекание: дорожки из-под крыла вокруг края, у загнутого конца упираются
    const fl = q.fl ?? 0, bl = b * Math.min(1, e); beads.visible = air && fl > 0.01;
    for (let i = 0; i < NB; i++) { const st = i % 5, u = wrap(t * 0.55 + Math.floor(i / 5) / 12 + st * 0.017, 1), a = lerp(-2.6, 2.3, u);
      const xu = lerp(6.4, 8.75, 1 - (1 - u) * (1 - u));
      dm.position.set(lerp(tp[0] - 0.25 + 0.95 * Math.cos(a), xu, bl), lerp(tp[1] + 0.55 * Math.sin(a), wy(xu) - 0.3, bl), le(XT) + 0.15 + st * 0.2 + u * u * lerp(0.7, 2.4, bl));
      dm.scale.setScalar(Math.max(0.001, fl * sm(u / 0.12) * sm((1 - u) / 0.15))); dm.updateMatrix(); beads.setMatrixAt(i, dm.matrix); } beads.instanceMatrix.needsUpdate = true;
    const cu = q.curl ?? 0; curl.visible = air && cu > 0.01; curl.position.set(tp[0] - 0.1, tp[1], tp[2] + 0.3); curl.scale.setScalar(Math.max(0.001, cu)); 
    const cs = q.cs ?? 0; ce.visible = air && cs > 0.01; ce.position.set(tp[0] + lerp(9, -0.1, sm(cs)), tp[1] + lerp(-3.4, 0.0, sm(cs)) - 0.9 * (q.roll ?? 0) + 0.08 * Math.sin(t * 4), 19); ce.rotation.set(0.12 * (q.roll ?? 0), 0.16 * (1 - cs), 2.75 * (q.roll ?? 0) - 0.25 * Math.sin(cs * Math.PI)); prop.rotation.z = t * 41;
    const fw = q.fleet ?? 0; fleet.visible = air && fw > 0.005; FL.forEach(([x, y, z], i) => { const d = Math.hypot(x, z) / 190, k = sm((fw * 1.25 - d) / 0.2); dm.position.set(x, y + 0.25 * Math.sin(t * 0.9 + i), z); dm.rotation.set(0, 0, 0); dm.scale.setScalar(Math.max(0.001, k)); dm.updateMatrix(); fleet.setMatrixAt(i, dm.matrix); }); fleet.instanceMatrix.needsUpdate = true;
    const al = (q.alarm ?? 0) * (0.75 + 0.25 * Math.sin(t * 9)); yl.forEach((m) => { m.material.color.set('#ffcf33').lerp(vCol.set('#e0301e'), al); m.material.emissive.copy(m.material.color); });
    const tw = q.tape ?? 1; tape.scale.x = Math.max(0.001, tw); tape.visible = tw > 0.01;
    const ru = q.rul ?? 0; rul.visible = ru > 0.01; rul.scale.y = Math.max(0.001, ru); rul.position.y = 0.4 * (1 - ru);
    // куб года и 4 %
    const f = q.fuel ?? 0, sl = q.slab ?? 0, H = Q * 0.96 * Math.max(0.002, f); liq.scale.y = H; liq.position.y = G0 + 0.02 + H / 2; const h4 = Q * 0.04, A = 3.69, u1 = sm(sl / 0.35), u2 = sm((sl - 0.3) / 0.7);
    slab.visible = f > 0.97; slab.scale.set(lerp(Q - 0.06, A, u2), lerp(h4, A, u2), lerp(Q - 0.06, A, u2)); slab.position.set(lerp(CX, 7.5, u2), lerp(G0 + 0.05 + Q * 0.96 + h4 / 2 + u1 * 1.6, G0 + 0.03 + A / 2, u2) + 5 * Math.sin(Math.PI * u2), lerp(CZ, 12, u2)); slab.rotation.y = u2 * Math.PI / 2;
    const lv = Math.max(0.002, q.lev ?? 0) * CQ; cl.scale.y = lv; cl.position.y = G0 + 0.15 + lv / 2;
    { const a = 1.9 - t * 0.33; mini.position.set(1 + 10.5 * Math.cos(a), 5.2, 10.5 * Math.sin(a) * 0.8); mini.rotation.set(0, -a, 0); mini.rotation.order = 'YXZ'; mini.rotation.z = 0.25; }
    ciCl.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * 0.25; });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
