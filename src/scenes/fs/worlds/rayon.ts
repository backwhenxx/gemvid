// @ts-nocheck
// Мир «Уоки-токи» (20.12, «Разберём!»): небоскрёб 20 Фенчерч-стрит, Лондон, 2013. 1 ед. = 1 м.
// Башня расширяется кверху; южный фасад (+z) вогнут в плане (центр утоплен на C) и нависает над улицей.
// Солнце бьёт в фасад, отражённые лучи сходятся в пятно F на улице Истчип (вдоль x, z 30…42), там стоит «Ягуар».
// q: t, sun (падающие лучи), ray (отражённые лучи), spot (горячее пятно), melt (зеркало и значок плавятся),
//    smoke (дымок от зеркала), egg (сковорода с яичницей), fins (козырьки-ламели выдвигаются снизу вверх), hl (фасад подсвечен)
// Каркас — citicorp.ts (город, текстура окон), но мир свой.
import * as THREE from 'three';
import {makeKit, hills, rnd, sm, lerp, vnoise} from '../kit';

export const NEAR = 0.5;
export const SKYFOLLOW = true;
export function S(x, z) { return 0; }
const H = 150, C = 5;
const W = (y) => 20 + 13 * Math.pow(y / H, 1.4);
const ZS = (y) => 13 + 15 * Math.pow(y / H, 1.6);
const ZN = (y) => -14 - 4 * Math.pow(y / H, 2);
const zs = (x, y) => ZS(y) - C * (1 - (x / W(y)) ** 2);
const F = [6, 0.18, 32];
export const T = {
  tower: [-18, 110, zs(-18, 110)], face: [6, 70, zs(6, 70)], spot: [F[0] - 2.5, 0.3, F[2] - 1.2], car: [5.2, 1.3, 32.6],
  mirror: [6.2, 1.16, 33.72], badge: [7.75, 0.94, 32.6], pan: [3.4, 0.15, 28.6], fins: [-10, 96, zs(-10, 96) + 1.2], roof: [0, 156, 0],
  gherkin: [-150, 120, -220], street: [-30, 0.3, 36], bus: [-40, 4, 38],
};
export const CAMS = {
  wide: {pos: [-130, 70, 270], look: [0, 78, 0], fov: 42},
  wide2: {pos: [-90, 62, 235], look: [0, 80, 10], fov: 42},
  side2: {pos: [-150, 40, 95], look: [0, 88, 10], fov: 42},
  car2: {pos: [10.6, 2.5, 38.6], look: [6.2, 1.1, 33.7], fov: 38},
  egg2: {pos: [1.0, 2.1, 25.2], look: [3.4, 0.15, 28.6], fov: 40},
  side: {pos: [-190, 55, 60], look: [0, 80, 4], fov: 42},
  face: {pos: [24, 62, 150], look: [0, 84, 12], fov: 42},
  sun: {pos: [-70, 24, 130], look: [0, 88, 14], fov: 42},
  rays: {pos: [80, 36, 120], look: [4, 40, 24], fov: 42},
  rays2: {pos: [56, 20, 165], look: [4, 40, 24], fov: 42},
  street: {pos: [-16, 6, 54], look: [6, 1.2, 32], fov: 40},
  car: {pos: [8.4, 1.75, 36.4], look: [6.2, 1.1, 33.7], fov: 38},
  badge: {pos: [10.8, 1.7, 35.0], look: [7.7, 0.9, 32.6], fov: 38},
  egg: {pos: [2.0, 1.5, 26.1], look: [3.4, 0.15, 28.6], fov: 40},
  up: {pos: [10, 3, 44], look: [0, 80, 14], fov: 44},
  fins: {pos: [40, 62, 105], look: [0, 92, 18], fov: 42},
  fins2: {pos: [-30, 48, 120], look: [0, 80, 16], fov: 42},
  end: {pos: [-80, 50, 200], look: [0, 72, 10], fov: 42},
  cover: {pos: [-70, 30, 150], look: [2, 70, 14], fov: 42},
};
export const ORBITS = {
  hook: {c: [2, 70, 18], r: [235, 205], h: [2, -8], a: [-55, -15], fov: 42},
  mid: {c: [2, 74, 14], r: [215, 205], h: [-6, 4], a: [25, 70], fov: 42},
  fin: {c: [2, 70, 18], r: [205, 235], h: [-8, 2], a: [-15, -55], fov: 42},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 260; scene.fog.far = 600; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -120; c.right = 120; c.top = 120; c.bottom = -120; c.far = 600; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, {pave: '#cfc8bb', asphalt: '#5d5f66', kerb: '#b9b3a8', steel: '#7d8792', alu: '#d9dcdc', roofT: '#8d8a86', jag: '#24443a', chrome: '#c9ccd0',
    tyre: '#26272b', glassDark: '#33404c', bus: '#c8332b', busW: '#2e3640', cab: '#1f2124', pan: '#2b2c30', white: '#ffffff', yolk: '#f2b530', water: '#6f93a6',
    gher: '#5f7f8c', lampP: '#3b3f45', tel: '#c22f28', grassP: '#8fb65e'});
  const {add, box, cyl, tree, cloud, M, blob} = K;

  // ── земля, Истчип (вдоль x), тротуары, Темза вдали
  { const g = new THREE.PlaneGeometry(1200, 1100); g.rotateX(-Math.PI / 2); g.translate(0, 0, -100); add(g, 'pave', 0, 0, 0, {cast: false}); }
  box(600, 0.12, 12, 'asphalt', 0, 0.06, 36, {r: 0.02, cast: false});
  box(600, 0.16, 0.4, 'kerb', 0, 0.08, 29.8, {r: 0.02, cast: false}); box(600, 0.16, 0.4, 'kerb', 0, 0.08, 42.2, {r: 0.02, cast: false});
  for (let i = -30; i <= 30; i++) box(2.2, 0.02, 0.18, 'white', i * 6, 0.135, 36, {r: 0.005, cast: false});
  box(16, 0.12, 600, 'asphalt', -70, 0.055, -40, {r: 0.02, cast: false}); box(16, 0.12, 600, 'asphalt', 80, 0.05, -40, {r: 0.02, cast: false});
  box(1200, 0.2, 90, 'water', 0, 0.1, 160, {r: 0.02, cast: false});
  // фонари и деревья вдоль улицы, красная телефонная будка
  for (let i = -6; i <= 6; i++) { const x = i * 14 + 3; if (Math.abs(x - 6) < 6) continue; cyl(0.09, 0.12, 5, 'lampP', x, 2.52, 29.4, {seg: 6}); box(0.5, 0.25, 0.9, 'lampP', x, 5, 29.8, {r: 0.04}); }
  for (const x of [-34, -20, 22, 36]) tree(x, 0.05, 44.2, 3.2, 1.6, 300 + x);
  { const tb = new THREE.Group(); tb.position.set(-3.2, 0.02, 27.6); scene.add(tb); box(1.0, 2.5, 1.0, 'tel', 0, 1.25, 0, {parent: tb, r: 0.06}); box(1.1, 0.18, 1.1, 'tel', 0, 2.6, 0, {parent: tb, r: 0.05});
    box(0.7, 1.4, 0.06, 'glassDark', 0, 1.35, 0.52, {parent: tb, r: 0.01, cast: false}); }

  // ── башня: кольца сечений по высоте → боковая поверхность (юг отдельно — им управляет hl)
  const winTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#d9dcdc'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#8aa5b8'; g.fillRect(3, 14, 58, 44);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })();
  const sideM = new THREE.MeshStandardMaterial({color: '#ffffff', map: winTex, roughness: 0.5, metalness: 0.1, flatShading: true});
  const southM = new THREE.MeshStandardMaterial({color: '#e6eef4', map: winTex, roughness: 0.3, metalness: 0.15, flatShading: true, emissive: new THREE.Color('#000000')});
  const NY = 30, NS = 18, FL = H / 37;
  const surf = (fn, nu, mat) => { // fn(u, y) → [x, z]; u 0..1 по горизонтали
    const pos = [], uv = [];
    for (let j = 0; j < NY; j++) for (let i = 0; i < nu; i++) {
      const y0 = (H * j) / NY, y1 = (H * (j + 1)) / NY, u0 = i / nu, u1 = (i + 1) / nu;
      const A = fn(u0, y0), B = fn(u1, y0), Cc = fn(u1, y1), D = fn(u0, y1);
      const L0 = 0, L1 = Math.hypot(B[0] - A[0], B[1] - A[1]);
      const off = fn.len ? fn.len(u0, y0) : 0;
      const P = [[A[0], y0, A[1], off, y0], [B[0], y0, B[1], off + L1, y0], [Cc[0], y1, Cc[1], off + L1, y1], [D[0], y1, D[1], off, y1]];
      for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(P[k][0], P[k][1], P[k][2]); uv.push(P[k][3] / 3.2, P[k][4] / FL); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; scene.add(m); return m;
  };
  const south = (u, y) => { const x = lerp(-W(y), W(y), u); return [x, zs(x, y)]; }; south.len = (u, y) => u * 2 * W(y) * 1.02;
  const north = (u, y) => { const x = lerp(W(y), -W(y), u); return [x, ZN(y) + 2 * (1 - (x / W(y)) ** 2) * 0 - 1.5 * (1 - (x / W(y)) ** 2)]; }; north.len = (u, y) => u * 2 * W(y);
  const east = (u, y) => [W(y), lerp(ZS(y), ZN(y), u)]; east.len = (u, y) => u * (ZS(y) - ZN(y));
  const west = (u, y) => [-W(y), lerp(ZN(y), ZS(y), u)]; west.len = (u, y) => u * (ZS(y) - ZN(y));
  surf(south, NS, southM); surf(north, 10, sideM); surf(east, 4, sideM); surf(west, 4, sideM);
  // крыша: плита + стеклянный «сад в небе» (скат к югу)
  { const sh = new THREE.Shape(); const N = 18; for (let i = 0; i <= N; i++) { const [x, z] = south(i / N, H); i ? sh.lineTo(x, -z) : sh.moveTo(x, -z); }
    for (let i = 0; i <= 10; i++) { const [x, z] = north(i / 10, H); sh.lineTo(x, -z); }
    const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); add(g, 'roofT', 0, H + 0.05, 0, {cast: false});
    const zT = ZS(H), zB = ZN(H), w = W(H) * 2 - 1.5;
    const p = new THREE.Shape(); p.moveTo(zB + 1, 0); p.lineTo(zT - C - 1, 0); p.lineTo(zT - C - 1, 4); p.lineTo(zB + 6, 12); p.lineTo(zB + 1, 12); p.lineTo(zB + 1, 0);
    const gg = new THREE.ExtrudeGeometry(p, {depth: w, bevelEnabled: false}); gg.rotateY(-Math.PI / 2); gg.translate(w / 2, H + 0.3, 0);
    add(gg, 'x', 0, 0, 0, {material: new THREE.MeshStandardMaterial({color: '#a9c3d2', roughness: 0.25, metalness: 0.2, flatShading: true})}); }
  // цоколь: тёмный вход, козырёк над входом
  box(30, 6, 0.3, 'glassDark', 0, 3.2, zs(0, 3) + 0.4, {r: 0.02, cast: false});

  // ── ламели (brise soleil): выезжают из фасада снизу вверх
  const finM = new THREE.MeshStandardMaterial({color: '#cfd4d6', roughness: 0.4, metalness: 0.3, flatShading: true, side: THREE.DoubleSide});
  const fins = [];
  for (let y = 24; y <= 140; y += 4) {
    const pos = [], n = 20, w = W(y) - 0.6;
    const pt = (x, o, dy) => [x, y + dy, zs(x, y) + o];
    for (let i = 0; i < n; i++) {
      const x0 = lerp(-w, w, i / n), x1 = lerp(-w, w, (i + 1) / n);
      const q = [pt(x0, 0.3, 0.12), pt(x0, 2.3, 0.12), pt(x1, 2.3, 0.12), pt(x1, 0.3, 0.12), pt(x0, 0.3, -0.12), pt(x0, 2.3, -0.12), pt(x1, 2.3, -0.12), pt(x1, 0.3, -0.12)];
      for (const f of [[0, 2, 1, 0, 3, 2], [4, 5, 6, 4, 6, 7], [1, 2, 6, 1, 6, 5]]) for (const k of f) pos.push(...q[k]);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, finM); m.castShadow = true; scene.add(m); fins.push(m);
  }

  // ── лучи: падающие (параллельно из неба) и отражённые (сходятся в F); мягкий конус пучка
  const sunD = new THREE.Vector3(-11, 17, 13).normalize();
  const rayMat = (c, o) => new THREE.MeshBasicMaterial({color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide});
  const inM = rayMat('#fff1b8', 0), outM = rayMat('#ffd36a', 0), coneM = rayMat('#ffe08a', 0);
  const seg = (a, b, wd, mat, ro) => { const d = new THREE.Vector3().subVectors(b, a), L = d.length(); const g = new THREE.BoxGeometry(wd, L, wd * 0.25); const m = new THREE.Mesh(g, mat);
    m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.renderOrder = ro; scene.add(m); return m; };
  const Fv = new THREE.Vector3(...F); let coneMesh; const rays = [];
  const facePts = []; for (const y of [55, 85, 115, 140]) for (const x of [-0.75, -0.25, 0.25, 0.75]) { const xx = x * W(y); facePts.push(new THREE.Vector3(xx, y, zs(xx, y) + 0.3)); }
  facePts.forEach((p) => { rays.push([seg(p.clone().addScaledVector(sunD, 60), p, 1.4, inM, 6), seg(p, Fv, 0.9, outM, 7)]); });
  { const top = new THREE.Vector3(0, 98, zs(0, 98) + 0.5), d = new THREE.Vector3().subVectors(Fv, top), L = d.length();
    const g = new THREE.CylinderGeometry(0.6, 30, L, 20, 1, true); const m = new THREE.Mesh(g, coneM); m.position.copy(top).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); m.renderOrder = 5; coneMesh = m; scene.add(m); }
  // пятно на улице: радиальный градиент
  const spotTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(0.35, 'rgba(255,214,110,0.85)'); gr.addColorStop(0.7, 'rgba(255,150,60,0.35)'); gr.addColorStop(1, 'rgba(255,140,60,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const spotM = new THREE.MeshBasicMaterial({map: spotTex, transparent: true, opacity: 0, depthWrite: false});
  const spot = new THREE.Mesh(new THREE.PlaneGeometry(11, 8), spotM); spot.rotation.x = -Math.PI / 2; spot.position.set(F[0] - 0.5, 0.2, F[2] - 1); spot.renderOrder = 8; scene.add(spot);

  // ── «Ягуар» у южного бордюра (вдоль x, нос к +x)
  const car = new THREE.Group(); car.position.set(5.2, 0.12, 32.6); scene.add(car);
  const jagM = K.M('jag', {}).clone(), jagBase = jagM.color.clone();
  add(K.rbox(5.0, 0.62, 1.88, 0.18), 'x', 0, 0.62, 0, {parent: car, material: jagM});
  add(K.rbox(2.6, 0.55, 1.62, 0.2), 'x', -0.35, 1.18, 0, {parent: car, material: jagM});
  box(2.3, 0.42, 1.66, 'glassDark', -0.35, 1.2, 0, {parent: car, r: 0.12, cast: false});
  for (const [x, z] of [[1.6, 0.86], [1.6, -0.86], [-1.6, 0.86], [-1.6, -0.86]]) cyl(0.36, 0.36, 0.26, 'tyre', x, 0.36, z, {parent: car, rot: [Math.PI / 2, 0, 0], seg: 12});
  box(0.08, 0.2, 1.5, 'chrome', 2.52, 0.62, 0, {parent: car, r: 0.03, cast: false});
  for (const z of [0.6, -0.6]) box(0.06, 0.16, 0.32, 'white', 2.5, 0.78, z, {parent: car, r: 0.03, cast: false, mat: {emissive: 1, ei: 0.4}});
  // зеркало (со стороны тротуара, −z… стоим у южного бордюра, тротуар со стороны −z? нет: тротуар z 30 — сторона −z)
  const mirG = new THREE.Group(); mirG.position.set(1.0, 1.02, 0.95); car.add(mirG);
  const mirM = new THREE.MeshStandardMaterial({color: '#24443a', roughness: 0.5, flatShading: true}), mirBase = mirM.color.clone();
  const mir = new THREE.Mesh(K.rbox(0.16, 0.2, 0.3, 0.05), mirM); mir.position.set(0, 0.02, 0.17); mirG.add(mir);
  const drip = new THREE.Mesh(K.blob(0.07, 9, 0.2, 1.4, 1, 1.6, 1, 1), mirM); drip.position.set(0, -0.12, 0.2); mirG.add(drip);
  const badgeM = new THREE.MeshStandardMaterial({color: '#d6d9dc', roughness: 0.25, metalness: 0.6, flatShading: true}), badgeBase = badgeM.color.clone();
  const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 12), badgeM); badge.rotation.z = Math.PI / 2; badge.position.set(2.55, 0.82, 0); car.add(badge);
  // сковорода с яичницей на тротуаре
  const pan = new THREE.Group(); pan.position.set(3.4, 0.02, 28.6); scene.add(pan);
  cyl(0.34, 0.3, 0.07, 'pan', 0, 0.035, 0, {parent: pan, seg: 16}); box(0.5, 0.04, 0.07, 'pan', 0.56, 0.06, 0, {parent: pan, r: 0.015});
  const whiteM = new THREE.MeshStandardMaterial({color: '#d9d2bd', transparent: true, opacity: 0.6, roughness: 0.6, flatShading: true}), wA = new THREE.Color('#d9d2bd'), wB = new THREE.Color('#ffffff');
  const eggW = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.025, 14), whiteM); eggW.position.set(-0.03, 0.085, 0.02); pan.add(eggW);
  const yolk = add(new THREE.SphereGeometry(0.07, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), 'yolk', 0.0, 0.098, 0.03, {parent: pan, cast: false});

  // ── город: кварталы с окнами, «Огурец», Темза
  const cTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#cfc5b2'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#56697c';
    for (let x = 4; x < 64; x += 16) g.fillRect(x, 8, 9, 40); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })();
  const bmats = ['#d8c6a6', '#b9b4ac', '#e0d6c4', '#a98f7c', '#c4bfb6'].map((col) => new THREE.MeshStandardMaterial({color: col, map: cTex, roughness: 1, flatShading: true}));
  const bld = (x, z, w, d, h, k) => { const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const f = Math.floor(i / 4); const sx = f < 2 ? d : w; uv.setXY(i, uv.getX(i) * sx / 7, uv.getY(i) * h / 3.6); } g.translate(x, h / 2, z);
    const m = new THREE.Mesh(g, bmats[((k % 5) + 5) % 5]); m.receiveShadow = true; m.castShadow = true; scene.add(m); box(w + 0.6, 0.6, d + 0.6, 'roofT', x, h + 0.3, z, {r: 0.05, cast: false}); };
  const r1 = rnd(11);
  for (let bx = -9; bx <= 9; bx++) for (let bz = -8; bz <= 4; bz++) {
    const x = bx * 34 + (r1() - 0.5) * 6, z = bz * 34 + 10 + (r1() - 0.5) * 6;
    if (Math.abs(x) < 52 && z > -60 && z < 130) continue; // площадка у башни и улица
    if (z > 20 && z < 52) continue; if (Math.abs(x + 70) < 20 || Math.abs(x - 80) < 20) continue;
    if (z > 95) continue; // набережная и Темза
    if (x < -105 && z > 20) continue; // коридор камер side/side2
    const far = Math.hypot(x, z); const h = 14 + r1() * 16 + (far > 120 ? r1() * 30 : 0);
    bld(x, z, 22 + r1() * 6, 20 + r1() * 6, h, bx * 7 + bz * 3 + 20);
  }
  for (const [i, x] of [-130, -110, -90, 70, 90, 110].entries()) bld(x, 70 + r1() * 4, 16, 14, 12 + r1() * 6, i); // низкие дома через улицу (не перед башней)
  // «Огурец» (30 Сент-Мэри-Экс) вдали
  { const pts = []; for (let i = 0; i <= 14; i++) { const v = i / 14; pts.push(new THREE.Vector2(Math.max(0.5, 27 * Math.sin(Math.PI * (0.18 + 0.82 * v)) * (1 - 0.15 * v)), v * 180)); }
    add(new THREE.LatheGeometry(pts, 14), 'gher', -150, 0, -220, {}); }
  hills(K, 'hillFar', -420, -520, (x, z) => 6 + 16 * (0.5 + 0.5 * Math.sin(x * 0.008 + 0.4)) + 6 * vnoise(x * 0.012, 5, z * 0.02), 14);
  const clouds = [cloud(sky, -120, 240, -360, 18, 51), cloud(sky, 60, 260, -380, 22, 52), cloud(sky, 220, 230, -340, 16, 53), cloud(sky, -260, 250, -380, 20, 54)];
  // красный автобус и чёрное такси по Истчип
  const bus = new THREE.Group(); scene.add(bus); box(11, 3.9, 2.5, 'bus', 0, 2.35, 0, {parent: bus, r: 0.25});
  for (const y of [1.9, 3.5]) { box(9.6, 0.8, 0.1, 'busW', -0.3, y, 1.28, {parent: bus, r: 0.03, cast: false}); box(9.6, 0.8, 0.1, 'busW', -0.3, y, -1.28, {parent: bus, r: 0.03, cast: false}); }
  for (const x of [-3.6, 3.4]) for (const z of [1.0, -1.0]) cyl(0.5, 0.5, 0.3, 'tyre', x, 0.5, z, {parent: bus, rot: [Math.PI / 2, 0, 0], seg: 12});
  const cab = new THREE.Group(); scene.add(cab); box(4.4, 0.8, 1.8, 'cab', 0, 0.75, 0, {parent: cab, r: 0.2}); box(2.4, 0.7, 1.6, 'cab', -0.3, 1.45, 0, {parent: cab, r: 0.2});
  box(2.1, 0.5, 1.64, 'glassDark', -0.3, 1.45, 0, {parent: cab, r: 0.1, cast: false});
  for (const [x, z] of [[1.4, 0.8], [1.4, -0.8], [-1.4, 0.8], [-1.4, -0.8]]) cyl(0.33, 0.33, 0.24, 'tyre', x, 0.33, z, {parent: cab, rot: [Math.PI / 2, 0, 0], seg: 12});

  const Yc = new THREE.Color('#ffd98a'), Dk = new THREE.Color('#141513'), Dull = new THREE.Color('#7b6e58');
  const animate = (q) => {
    const t = q.t ?? 0, fn = q.fins ?? 0, block = 1 - sm(fn * 1.1);
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.8 + 0.3 * i); });
    southM.emissive.copy(Yc).multiplyScalar(0.22 * sm(q.hl ?? 0));
    inM.opacity = 0.32 * sm(q.sun ?? 0); outM.opacity = 0.42 * sm(q.ray ?? 0) * block; coneM.opacity = 0.11 * sm(q.ray ?? 0) * block;
    spotM.opacity = sm(q.spot ?? 0) * block; spot.visible = spotM.opacity > 0.005; coneMesh.visible = coneM.opacity > 0.002; rays.forEach(([a, b]) => { a.visible = inM.opacity > 0.005; b.visible = outM.opacity > 0.005; });
    fins.forEach((m, k) => { const a = sm(fn * (fins.length * 0.5 + 1) - k * 0.5); m.visible = a > 0.01; m.position.z = -2.4 * (1 - a); });
    const ml = sm(q.melt ?? 0);
    mir.scale.set(1, 1 - 0.45 * ml, 1 + 0.15 * ml); mir.rotation.x = 0.5 * ml; mir.position.y = 0.02 - 0.06 * ml;
    drip.scale.setScalar(Math.max(0.01, ml)); drip.visible = ml > 0.02; mirM.color.copy(mirBase).lerp(Dk, 0.7 * ml);
    badge.scale.set(1 - 0.3 * ml, 1, 1 - 0.35 * ml); badge.rotation.x = 0.6 * ml; badgeM.color.copy(badgeBase).lerp(Dull, ml); badgeM.metalness = 0.6 * (1 - ml);
    jagM.color.copy(jagBase);
    const e = q.egg ?? 0; pan.visible = e > 0.001; whiteM.color.copy(wA).lerp(wB, sm(e)); whiteM.opacity = 0.6 + 0.4 * sm(e); eggW.scale.set(0.8 + 0.25 * sm(e), 1, 0.8 + 0.25 * sm(e));
    const ub = ((t * 7 + 60) % 300) - 150; bus.position.set(ub, 0.12, 39.4);
    const uc = 150 - ((t * 9 + 40) % 300); cab.position.set(uc, 0.12, 34.8); cab.rotation.y = Math.PI;
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
