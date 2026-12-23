// @ts-nocheck
// Мир «Путь чемодана» (24.12, «Разберём!», Ф5): подземная багажная система аэропорта Дубай. 1 ед. = 0,5 м, срез z=3 («аквариум»).
// Путь — chemodanPath.ts (s — длина пути). Камера едет за чемоданом: в сцене `fol: [ключ, ключ]` (FOL) + `s`.
// Стойка и шторка x=3 → спуск на 5 этажей → сканер x=55 → ручной разбор x=72 → рентген x=80…90 → лоток x=102.6 → разгон →
// стеллаж x=184 → жёлоб x=222 → контейнер x=234. Перрон и самолёт — x≥290.
// q: t, s, tilt (лоток над жёлобом 0..1), fly (самолёт 0..1), lampG (сканер зелёный 0..1)
import * as THREE from 'three';
import {makeKit, cutFace, rnd, sm, lerp, hash3} from '../kit';
import {posAt, sAtX, SLIFT, SCELL, SBACK, SCHUTE, STRAY, SEND} from './chemodanPath';

export const NEAR = 0.5;
export const SKYFOLLOW = true;
export const base = (s) => posAt(s);
// планы относительно чемодана
export const FOL = {
  start: {pos: [-5.4, 2.0, 7.6], look: [2.2, -0.25, -0.6], fov: 44}, start2: {pos: [0.8, 2.4, 9.5], look: [0.8, -0.7, -0.4], fov: 42},
  deep: {pos: [5, 9, 37], look: [5, -2.5, -4], fov: 44}, deep2: {pos: [7, 6, 26], look: [5, -2.0, -4], fov: 44},
  scan: {pos: [3.0, 1.8, 7.8], look: [0.4, -0.65, -0.2], fov: 42}, scan2: {pos: [2.0, 1.0, 5.4], look: [0.2, 0.0, 0], fov: 42},
  div: {pos: [1.0, 7.5, 17], look: [3.0, -2.2, -3.0], fov: 44},
  xr: {pos: [-1.6, 1.7, 10], look: [0.8, 0.1, -0.2], fov: 42}, xr2: {pos: [0.6, 1.1, 9.2], look: [0.2, -0.6, 0], fov: 44},
  tray: {pos: [3.8, 2.9, 9], look: [0.5, -0.9, 0], fov: 42}, tray2: {pos: [5.5, 2.2, 8.5], look: [0.2, -0.5, 0], fov: 42},
  fast: {pos: [7.0, 2.4, 9.5], look: [-0.8, -0.6, -1], fov: 46}, fast2: {pos: [-4.5, 3.6, 13.5], look: [3.0, -1, -1.5], fov: 48},
  rack0: {pos: [-3, 2.5, 18], look: [1, -0.5, -2], fov: 46}, rack: {pos: [-3, 0.5, 38], look: [0, -4.0, -4], fov: 46},
  chute0: {pos: [4, 3.4, 15], look: [2.0, -1.9, -1], fov: 44}, chute1: {pos: [0.5, 3.0, 13], look: [1.0, -0.8, -0.5], fov: 44},
  box: {pos: [3, 3.0, 12.5], look: [0.9, -0.5, 0], fov: 44},
  load: {pos: [9, 1.5, 25], look: [-1, 2.2, -8], fov: 48}, load2: {pos: [7, 1.5, 22], look: [0, 1.4, -4], fov: 48},
  left: {pos: [-10, 1.7, 3.2], look: [6, 2.3, -1.4], fov: 48}, left2: {pos: [-7.2, 1.5, 2.4], look: [4, 1.9, -0.4], fov: 48},
  out: {pos: [-7.5, 2.2, 8.0], look: [1.8, -0.3, -0.6], fov: 44}, out2: {pos: [-5.4, 2.0, 7.6], look: [2.2, -0.25, -0.6], fov: 44},
  cover: {pos: [4.5, 2.2, 7.5], look: [0, 0.2, 0], fov: 42},
};
export const CAMS = {far: {pos: [20, 5, 60], look: [20, -8, -5], fov: 44}};
// точки подписей относительно чемодана ("@имя")
export const FT = {
  tag: [0.32, 0.0, 0.42], top: [0, 0.6, 0.2], front: [0.2, 0, 0.35], tray: [0.9, -0.62, 0.9], wheel: [-0.6, -0.55, 0.2],
};
export const T = {
  curtain: [3, 3.6, 0], scanner: [55, -9.8, 0], manual: [72, -12.8, -8], xray: [85, -9.6, 1], rack: [176, -10, -3.4], lift: [184, -3, 0],
  chute: [222, -19.6, -4], cont: [242, -17.4, 1.7], hold: [340, 10, -9], plane: [352, 14, -11], floors: [58, -22, -16],
};
const COL = {sandA: '#e3c48c', sandB: '#cfa86c', sandC: '#b98f5e', rockA: '#96765a', wallB: '#8fc0dd', wallC: '#74a9cb', colm: '#cfe0ea', floorB: '#a9c6d6',
  belt: '#30353f', beltS: '#59606d', rail: '#b9c3cc', steelB: '#5b88ad', trayY: '#f4b92e', trayD: '#c98f1a', caseR: '#e2452f', caseD: '#a92c1e', cream: '#fbf3e2',
  blue: '#2f7fc0', teal: '#1f8f8c', hall: '#efe7da', hallF: '#d8cfc2', counter: '#3a6f8f', rubber: '#23262d', lampW: '#fff1c8', laser: '#ff2a1c', green: '#43c26a',
  apron: '#b9b3a8', plane: '#fbf8f2', livery: '#1f8f8c', engine: '#5d6b78', tower: '#c9d2da', glassB: '#7fb3cf', palm: '#5c9a55', cont: '#c7d0d8', dark: '#2a2f3a', rackB: '#3f77a8', rackO: '#e8842c'};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 110; scene.fog.far = 620; }
  let sun = null; scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { sun = o; const c = o.shadow.camera; c.left = -32; c.right = 32; c.top = 32; c.bottom = -32; c.far = 140; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, COL), {add, box, cyl, blob, cloud, rbox} = K;
  const nb = (w, h, d, role, x, y, z, o = {}) => box(w, h, d, role, x, y, z, {r: 0.02, cast: false, ...o});
  const sign = (text, w, h, x, y, z, bg, fg, o = {}) => {
    const cv = document.createElement('canvas'); cv.height = 128; cv.width = Math.round(128 * w / h); const c = cv.getContext('2d');
    c.fillStyle = bg; c.fillRect(0, 0, cv.width, 128); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
    let fs = 84; do { c.font = `bold ${fs}px sans-serif`; fs -= 4; } while (c.measureText(text).width > cv.width * 0.9 && fs > 20); c.fillText(text, cv.width / 2, 68);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: tx})); m.position.set(x, y, z); if (o.ry) m.rotation.y = o.ry; (o.parent || scene).add(m);
    if (!o.bare) { const b = nb(w + 0.24, h + 0.24, 0.12, 'dark', x, y, z, {parent: o.parent}); if (o.ry) b.rotation.y = o.ry; b.position.x -= Math.sin(o.ry || 0) * 0.12; b.position.z -= Math.cos(o.ry || 0) * 0.12; }
    return m;
  };
  const inst = (geo, mats, n, colored) => { const im = new THREE.InstancedMesh(geo, mats, n); im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; scene.add(im); return im; };
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), zero = new THREE.Vector3(1e-4, 1e-4, 1e-4);
  const put = (im, i, x, y, z, rx = 0, ry = 0, rz = 0, sc = one) => { e3.set(rx, ry, rz); q4.setFromEuler(e3); v3.set(x, y, z); m4.compose(v3, q4, sc); im.setMatrixAt(i, m4); };
  const white = new THREE.MeshStandardMaterial({color: '#ffffff', flatShading: true, roughness: 1});

  // ── грунт в разрезе: песок Дубая
  const LV = [0, -5, -14, -24, -60];
  cutFace(K, ['sandA', 'sandB', 'sandC', 'rockA'], (k, x) => (k === 0 ? -0.05 : LV[k] + 0.5 * Math.sin(x * 0.13 + k * 2)), -140, 290, [{x0: 6, x1: 250, y0: -28, y1: 0}], 3, 1);
  // ── подземный зал
  nb(246, 0.6, 26, 'floorB', 128, -28.3, -10); nb(246, 29, 0.6, 'wallB', 128, -14, -22.3);
  nb(0.6, 28, 25, 'wallC', 5.7, -14, -9.6); nb(0.6, 28, 25, 'wallC', 250.3, -14, -9.6);
  nb(228, 1.2, 25, 'colm', 136, -0.7, -9.6);                                   // перекрытие (передняя кромка — срез)
  for (let x = 20; x < 250; x += 14) { nb(1.3, 27, 1.3, 'colm', x, -14.5, -20.6); for (const y of [-5.6, -11.2, -16.8, -22.4]) nb(9, 0.35, 0.18, 'lampW', x + 7, y + 3.6, -21.85, {mat: {emissive: 1, ei: 0.75}}); }
  for (const y of [-5.6, -11.2, -16.8, -22.4]) { nb(236, 0.4, 4.2, 'colm', 131, y, -19.8); for (const h of [0.9, 1.7]) nb(236, 0.12, 0.12, 'trayY', 131, y + h, -17.8); for (let x = 16; x < 250; x += 6) nb(0.14, 1.8, 0.14, 'trayY', x, y + 0.9, -17.8); }
  for (let i = 1; i <= 5; i++) sign('−' + i, 3.2, 2.4, 27, -5.6 * i + 3.3, -19.5, '#f4b92e', '#23262d', {bare: true});
  for (const z of [1.4, -15.6]) nb(238, 0.1, 0.35, 'trayY', 130, -27.95, z); for (let x = 14; x < 246; x += 8) nb(4, 0.1, 0.3, 'cream', x, -27.95, -0.9);
  for (let i = 0; i < 6; i++) { const x = 196 + i * 8.4; nb(5.4, 4.4, 4.2, i % 2 ? 'cont' : 'cream', x, -25.8, -15.5); nb(5.5, 0.6, 0.2, 'blue', x, -24.6, -13.35); }
  // фоновые пути: лотки навстречу и попутно
  const TR = [{y: -9.6, z: -7, v: 9}, {y: -13.2, z: -11, v: -11}, {y: -20.6, z: -5.5, v: -13}, {y: -23.6, z: -10, v: 8}, {y: -5.2, z: -13.5, v: 10}, {y: -17.4, z: -14.5, v: -8}, {y: -24.8, z: -3.2, v: 11}];
  const TX0 = 48, TX1 = 160, TL = TX1 - TX0;
  for (const r of TR) { for (const s of [-0.75, 0.75]) nb(TL, 0.22, 0.2, 'rail', (TX0 + TX1) / 2, r.y - 0.2, r.z + s); nb(TL, 0.18, 1.1, 'steelB', (TX0 + TX1) / 2, r.y - 0.45, r.z);
    for (let x = TX0 + 4; x < TX1; x += 14) nb(0.3, 28 + r.y - 0.5, 0.3, 'steelB', x + (r.z % 3), (-28 + r.y - 0.5) / 2, r.z); }
  const NB = 12, trayI = inst(rbox(2.3, 0.28, 1.6, 0.06), K.M('trayY'), NB * TR.length), bagI = inst(rbox(1.5, 0.95, 0.75, 0.12), white, NB * TR.length);
  const BC = ['#4b6f94', '#5f8f7a', '#8a6a52', '#7a7f8c', '#3f4a5e', '#a98f6a', '#6d5a86', '#90a4b4'].map((c) => new THREE.Color(c));
  for (let i = 0; i < NB * TR.length; i++) bagI.setColorAt(i, BC[Math.floor(hash3(i, 2, 5) * 8)]);

  // ── лента и рельсы вдоль пути
  const ribbon = (s0, s1, z0, z1, h0, h1, role, o = {}) => {
    const P = [], n = Math.ceil((s1 - s0) / 0.6); const face = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < n; i++) { const a = posAt(s0 + (s1 - s0) * i / n), b = posAt(s0 + (s1 - s0) * (i + 1) / n);
      const A = (z, h) => [a[0], a[1] + h, z], B = (z, h) => [b[0], b[1] + h, z];
      face(A(z1, h1), B(z1, h1), B(z0, h1), A(z0, h1)); face(A(z1, h0), B(z1, h0), B(z1, h1), A(z1, h1)); face(A(z0, h1), B(z0, h1), B(z0, h0), A(z0, h0)); face(A(z0, h0), B(z0, h0), B(z1, h0), A(z1, h0)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return add(g, role, 0, 0, 0, {cast: false, mat: {smooth: true}, ...o});
  };
  const SB = STRAY - 1.2;                                                         // конец ленты
  ribbon(0, SB, -0.85, 0.85, -0.85, -0.57, 'belt'); for (const z of [-0.95, 0.95]) ribbon(0, SB, z - 0.1, z + 0.1, -0.95, -0.45, 'rail');
  ribbon(0, SB, -0.8, 0.8, -1.25, -0.95, 'steelB');
  const NS = 56, stripe = inst(new THREE.BoxGeometry(0.16, 0.05, 1.62), K.M('beltS'), NS);
  const legs = (x, y, z = 0, w = 0.75, bot = -28) => { for (const s of [-w, w]) nb(0.24, y - bot, 0.24, 'steelB', x, (y + bot) / 2, z + s); nb(0.3, 0.3, w * 2 + 0.5, 'steelB', x, y - 0.15, z); };
  for (let x = -6; x < 6; x += 4) legs(x, 0.4, 0, 0.75, 0);
  for (let x = 26; x < 102; x += 7) if (Math.abs(x - 85) > 5) legs(x, posAt(sAtX(x))[1] - 1.25);
  const track = (s0, s1) => { for (const z of [-0.7, 0.7]) ribbon(s0, s1, z - 0.13, z + 0.13, -1.12, -0.88, 'rail'); ribbon(s0, s1, -0.3, 0.3, -1.4, -1.14, 'steelB'); };
  track(SB + 0.2, SLIFT - 2.6); track(SBACK + 2.6, SCHUTE + 1.6);
  for (let x = 106; x < 180; x += 4) { const y = posAt(sAtX(x))[1]; nb(0.35, 0.2, 2.0, 'steelB', x, y - 1.28, 0); if (x % 8 === 2) legs(x, y - 1.4); }
  for (let x = 190; x < 222; x += 8) legs(x, -15.4 - 1.4);
  // рамы туннеля разгона
  for (let x = 112; x < 160; x += 8) { const y = posAt(sAtX(x))[1]; for (const z of [-2.0, 2.0]) nb(0.45, 5.0, 0.45, 'trayD', x, y + 1.0, z); nb(0.45, 0.45, 4.45, 'trayY', x, y + 3.5, 0); nb(0.2, 0.18, 2.6, 'lampW', x, y + 3.2, 0, {mat: {emissive: 1, ei: 1.1}}); }

  // ── зал вылета: пол, стойка с весами, стена со шторкой
  nb(146, 0.6, 27, 'hallF', -67.5, -0.32, -10.6); nb(58, 0.5, 14, 'hallF', 36, 0.2, -17.6);
  box(5.2, 2.3, 1.5, 'counter', -7.4, 1.15, -3.0, {r: 0.08}); nb(5.6, 0.2, 1.9, 'cream', -7.4, 2.4, -3.0); nb(0.2, 1.6, 0.2, 'steelB', -6.0, 3.2, -3.0);
  sign('23,0 кг', 2.5, 1.0, -6.0, 4.4, -2.7, '#14202a', '#ffd54a');
  // стена: над шторкой и за лентой
  nb(0.5, 5.2, 9.0, 'teal', 3.1, 6.6, -2.4); nb(0.5, 4.0, 5.2, 'teal', 3.1, 2.0, -4.1); nb(0.7, 0.35, 3.0, 'trayY', 3.1, 4.05, 0); nb(0.7, 3.9, 0.35, 'trayY', 3.1, 2.0, -1.5);
  sign('БАГАЖ', 3.6, 1.15, 2.76, 5.6, -0.4, '#f4b92e', '#23262d', {ry: -Math.PI / 2, bare: true});
  const strips = []; for (let i = 0; i < 7; i++) { const g = new THREE.Group(); g.position.set(3.1, 3.9, -1.17 + i * 0.39); scene.add(g); box(0.08, 2.85, 0.35, 'rubber', 0, -1.42, 0, {parent: g, r: 0.02}); strips.push(g); }
  // стойки в глубине, табло, колонны, стекло
  for (let i = 0; i < 6; i++) { const x = -44 + i * 7.4; if (x > -3) continue; box(4.6, 2.3, 1.6, 'counter', x, 1.15, -10, {r: 0.08}); nb(5, 0.2, 2, 'cream', x, 2.4, -10); sign('A' + (i + 1), 1.7, 1.2, x, 6.2, -10, '#1f8f8c', '#fbf3e2'); nb(0.14, 3.2, 0.14, 'steelB', x, 4.0, -10.2); }
  for (let x = -66; x <= 64; x += 13) { cyl(0.6, 0.6, 16, 'cream', x, 8, -14, {seg: 14, cast: false}); cyl(1.7, 0.6, 2.4, 'cream', x, 14.9, -14, {seg: 14, cast: false}); }
  for (let x = -72; x <= 64; x += 4) nb(0.22, 16, 0.22, 'rail', x, 8, -23.8); for (const y of [4, 8, 12]) nb(138, 0.2, 0.2, 'rail', -4, y, -23.8);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(138, 16), new THREE.MeshBasicMaterial({color: '#cfe6f2', transparent: true, opacity: 0.28, depthWrite: false})); m.position.set(-4, 8, -24.1); scene.add(m); }
  for (let i = 0; i < 24; i++) { const x0 = -73 + i * 5.8; nb(5.7, 0.9, 30, i % 2 ? 'hall' : 'cream', x0 + 2.8, 16.6 + 2.2 * Math.sin((i + 0.5) / 24 * Math.PI), -11.6); }
  // отсек за шторкой
  nb(22, 0.4, 0.4, 'trayY', 15, 0.9, -1.9); nb(60, 6.5, 0.4, 'wallC', 34, 3.0, -10.3);
  // ── перрон, самолёты, башня, город, пальмы
  nb(520, 0.5, 260, 'apron', 60, -0.4, -154); nb(700, 0.4, 400, 'sandA', 0, -1.0, -400);
  nb(420, 0.5, 90, 'apron', 500, -0.4, 21); nb(560, 0.5, 200, 'apron', 580, -0.42, -124);
  for (let i = 0; i < 22; i++) { nb(9, 0.12, 0.7, 'trayY', 296 + i * 16, -0.06, 9); nb(9, 0.12, 0.7, 'cream', 296 + i * 16, -0.06, -46); }
  const plane = (x, z, ry, o = {}) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); const p = {parent: g}, R = 5.4, Y = 11;
    const cy = (rt, rb, h, role, X, YY, Z, oo = {}) => cyl(rt, rb, h, role, X, YY, Z, {parent: g, seg: 24, rot: [0, 0, -Math.PI / 2], mat: {smooth: true}, cast: false, ...oo});
    cy(R, R, 74, 'plane', 0, Y, 0); { const n = add(new THREE.SphereGeometry(R, 24, 16), 'plane', 37, Y, 0, {parent: g, mat: {smooth: true}, cast: false}); n.scale.set(1.9, 1, 1); }
    { const t = cy(1.0, R, 24, 'plane', -49, Y + 1.6, 0); t.rotation.z = Math.PI / 2 - 0.0; t.geometry = new THREE.CylinderGeometry(1.0, R, 24, 24); t.position.y = Y + 1.2; t.rotation.z = Math.PI / 2; }
    nb(80, 0.7, 0.3, 'livery', -2, Y - 0.6, R - 0.06, p); nb(80, 0.7, 0.3, 'livery', -2, Y - 0.6, -R + 0.06, p);
    for (let i = 0; i < 22; i++) nb(1.0, 1.25, 0.24, 'dark', -33 + i * 3.1, Y + 1.7, R * 0.955, {parent: g, r: 0.2});
    nb(3.2, 1.3, 7.2, 'dark', 42.2, Y + 1.9, 0, {parent: g, r: 0.3});
    const wing = (sz) => { const sh = new THREE.Shape(); sh.moveTo(9, 0); sh.lineTo(-7, 0); sh.lineTo(-21, 40); sh.lineTo(-16, 40); sh.closePath(); const w = add(new THREE.ExtrudeGeometry(sh, {depth: 0.9, bevelEnabled: false}), 'cont', 2, Y - 2.6, 0, {parent: g, cast: false, mat: {side: THREE.DoubleSide}}); w.rotation.x = sz > 0 ? Math.PI / 2 : -Math.PI / 2; w.position.z = sz * 3.6; };
    wing(1); wing(-1); for (const s of [-1, 1]) { cy(2.3, 1.9, 7, 'engine', 3.5, Y - 5.0, s * 15, {seg: 18}); cy(2.45, 2.45, 1.2, 'plane', 7.2, Y - 5.0, s * 15, {seg: 18}); nb(5, 2.2, 0.7, 'cont', 1, Y - 3, s * 15, p); }
    { const sh = new THREE.Shape(); sh.moveTo(-42, Y + 4); sh.lineTo(-56, Y + 3); sh.lineTo(-64, Y + 20); sh.lineTo(-57, Y + 20); sh.closePath(); add(new THREE.ExtrudeGeometry(sh, {depth: 0.9, bevelEnabled: false}), 'livery', 0, 0, -0.45, {parent: g, cast: false}); }
    for (const s of [-1, 1]) nb(7, 0.5, 13, 'cont', -55, Y + 2.2, s * 7, p);
    for (const [X, Z] of [[34, 0], [-6, 5], [-6, -5]]) { nb(0.7, Y - 5, 0.7, 'rail', X, (Y - 3) / 2 + 0.6, Z, p); for (const s of [-0.7, 0.7]) cyl(1.35, 1.35, 0.8, 'dark', X, 1.3, Z + s, {parent: g, seg: 14, rot: [Math.PI / 2, 0, 0], cast: false}); }
    return g;
  };
  plane(20, -78, 0.35); plane(170, -86, 0.2);
  const PL = plane(366, -16, 0);
  // проём багажника и поднятая створка
  const door = new THREE.Group(); PL.add(door); nb(5.6, 4.6, 0.9, 'dark', -26, 7.5, 4.45, {parent: door}); nb(6.2, 0.3, 1.1, 'trayY', -26, 5.1, 4.6, {parent: door}); { const d = nb(5.6, 0.35, 4.4, 'plane', -26, 10.4, 6.6, {parent: door}); d.rotation.x = -0.25; }
  // погрузчик-ножницы
  const lift = new THREE.Group(); scene.add(lift); const plat = nb(7, 0.5, 5.4, 'trayY', 340, 0, -1.4, {parent: lift}); nb(9, 1.1, 5.2, 'steelB', 340, 0.95, -1.4, {parent: lift});
  for (const X of [336.6, 343.4]) for (const Z of [1.1, -3.9]) cyl(0.75, 0.75, 0.6, 'dark', X, 0.75, Z, {parent: lift, seg: 12, rot: [Math.PI / 2, 0, 0], cast: false});
  const sci = []; for (const Z of [0.7, -3.5]) for (const s of [-1, 1]) sci.push([nb(1, 0.3, 0.25, 'rail', 340, 2, Z + s * 0.14, {parent: lift}), s]);
  // тележка, на которой чемодан остался
  { box(4.6, 0.4, 2.6, 'steelB', 323, 1.95, -3, {r: 0.05}); for (const X of [321.2, 324.8]) for (const Z of [-1.8, -4.2]) cyl(0.6, 0.6, 0.4, 'dark', X, 0.62, Z, {seg: 12, rot: [Math.PI / 2, 0, 0]}); nb(4.2, 0.9, 0.2, 'steelB', 323, 1.3, -3); }
  for (const [x, z] of [[300, -6], [308, 2]]) { add(new THREE.ConeGeometry(0.5, 1.5, 8), 'rackO', x, 0.6, z); }
  // башня, город
  cyl(2.2, 3, 44, 'tower', 92, 22, -96, {seg: 12, cast: false}); cyl(6, 3.6, 5, 'glassB', 92, 46, -96, {seg: 12, cast: false}); cyl(6.6, 6.2, 1.2, 'tower', 92, 49, -96, {seg: 12, cast: false});
  { const r = rnd(8); for (let i = 0; i < 70; i++) { const x = lerp(-260, 700, (i + r()) / 70), h = 22 + r() * 46 * (0.4 + r()), w = 9 + r() * 9; nb(w, h, w, r() > 0.5 ? 'tower' : 'glassB', x, h / 2 - 1, -290 - r() * 40, {}); }
    for (const [cx, k] of [[60, 1], [470, 1]]) [[15, 60], [11, 95], [7, 125], [3.4, 150], [0.9, 178]].forEach(([w, h]) => cyl(w * 0.86, w, h, 'tower', cx, h / 2, -270, {seg: 6, cast: false})); }
  { const r = rnd(18); for (let i = 0; i < 26; i++) { const h = 20 + r() * 50, w = 10 + r() * 9; nb(w, h, w, r() > 0.5 ? 'tower' : 'glassB', 730 + r() * 50, h / 2 - 1, -190 + i * 11, {}); } [[13, 60], [9, 95], [5, 125], [1.2, 155]].forEach(([w, h]) => cyl(w * 0.86, w, h, 'tower', 740, h / 2, -110, {seg: 6, cast: false})); }
  const palm = (x, z, h) => { cyl(0.28, 0.42, h, 'trunk', x, h / 2, z, {seg: 7, cast: false}); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, m = add(new THREE.ConeGeometry(0.55, 4.6, 4), 'palm', x + Math.cos(a) * 2.0, h - 0.35, z + Math.sin(a) * 2.0, {cast: false}); m.rotation.order = 'YXZ'; m.rotation.set(0, -a, -Math.PI / 2 - 0.35); m.scale.z = 0.35; } };
  for (let x = 74; x < 285; x += 17) palm(x + 3 * hash3(x, 1, 1), -8 - 6 * hash3(x, 2, 1), 8 + 3 * hash3(x, 3, 1));

  // ── сканер-арка
  const arch = (x, y, role, w = 1.2) => { for (const z of [-2.4, 2.4]) nb(w, 6.4, 0.5, role, x, y + 0.6, z); nb(w, 0.7, 5.3, role, x, y + 3.9, 0); };
  arch(55, -13.4, 'blue'); const lampG = nb(0.5, 0.5, 1.6, 'green', 55, -8.95, 0, {mat: {emissive: 1, ei: 1.3}}); sign('СКАНЕР', 3.8, 1.0, 55, -7.9, 0.6, '#2f7fc0', '#ffffff');
  const lasM = new THREE.MeshBasicMaterial({color: COL.laser, transparent: true, opacity: 0.85, depthWrite: false}), lasers = [];
  for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.05, 0.05), lasM); m.renderOrder = 8; m.userData.noLine = true; scene.add(m); lasers.push(m); }
  const LP = [[55, -9.6, -1.8], [55, -9.6, -0.9], [55, -9.6, 0], [55, -9.6, 0.9], [55, -9.6, 1.8], [55, -11, 2.1], [55, -12.6, 2.1]];
  // ── ручной разбор: боковая лента в глубину, стол, табличка
  nb(2.0, 0.35, 8.6, 'belt', 72, -14.15, -5.2); for (const s of [-1.1, 1.1]) nb(0.2, 0.5, 8.6, 'rail', 72 + s, -14.05, -5.2); nb(5.5, 0.4, 3, 'cream', 72, -14.2, -11); for (const s of [-2.3, 2.3]) nb(0.3, 13.6, 0.3, 'steelB', 72 + s, -21.2, -11);
  sign('РУЧНОЙ РАЗБОР', 7.2, 1.35, 72, -9.7, -11.5, '#c8352b', '#ffffff'); nb(0.2, 3.4, 0.2, 'steelB', 69.2, -12.2, -11.7); nb(0.2, 3.4, 0.2, 'steelB', 74.8, -12.2, -11.7);
  const pusher = nb(0.3, 0.8, 1.9, 'rackO', 70.8, -13.4, 0);
  { const g = new THREE.Group(); g.position.set(70.6, -12.9, -11); scene.add(g); box(1.4, 0.95, 0.7, 'wallC', 0, 0, 0, {parent: g, r: 0.12}); }
  // ── рентген: корпус с окном спереди
  nb(10, 0.9, 3.6, 'cream', 85, -15.1, 0); nb(10, 1.5, 3.6, 'cream', 85, -10.6, 0); nb(10, 3.0, 0.4, 'dark', 85, -12.9, -1.6);
  for (const x of [79.7, 90.3]) { nb(0.7, 5.6, 0.6, 'blue', x, -12.7, 1.6); nb(0.7, 5.6, 0.6, 'blue', x, -12.7, -1.6); nb(0.7, 1.7, 3.8, 'blue', x, -10.6, 0); }
  nb(10, 12.4, 2.6, 'steelB', 85, -21.8, 0); sign('РЕНТГЕН', 3.2, 0.8, 85, -10.85, 1.95, '#23262d', '#7fe0ff', {bare: true});
  const xGlow = nb(9.6, 0.22, 0.3, 'glassB', 85, -11.5, -1.2, {mat: {emissive: 1, ei: 1.4}});

  // ── стеллаж: стойки, полки, лотки с чемоданами; пустая ячейка — наша
  const CX = 184, RW = 11, RJ = [-6, 1];
  for (let i = -RW / 2; i <= RW / 2 + 0.1; i++) for (const z of [-3.2, -6.4]) nb(0.3, 26.5, 0.3, 'rackB', CX + i * 4 - (RW % 2 ? 0 : 2), -14.9, z);
  const cells = []; for (let j = RJ[0]; j <= RJ[1]; j++) { const y = -8 + j * 3.1; for (const z of [-3.2, -6.4]) nb(RW * 4 + 0.3, 0.28, 0.28, 'rackO', CX, y - 0.98, z); for (let i = -5; i <= 5; i++) if (!(i === 0 && j === 0)) cells.push([CX + i * 4, y, i, j]); }
  const cT = inst(rbox(2.3, 0.28, 1.7, 0.06), K.M('trayY'), cells.length), cB = inst(rbox(1.6, 1.1, 0.7, 0.13), white, cells.length);
  cells.forEach(([x, y, i, j], k) => { put(cT, k, x, y - 0.68, -4.7); const f = hash3(i, j, 3) > 0.12; const w = 0.8 + 0.35 * hash3(i, j, 8); put(cB, k, x, y + (w - 1) * 0.55, -4.6, 0, 0, 0, f ? new THREE.Vector3(w, w, 1) : zero); cB.setColorAt(k, BC[Math.floor(hash3(i, j, 5) * 8)]); });
  nb(RW * 4 + 2, 27, 0.3, 'wallC', CX, -14.6, -8.2);
  // лифт стеллажа
  for (const s of [-1.75, 1.75]) nb(0.4, 26.5, 0.4, 'trayY', CX + s, -14.8, 0.9); nb(4, 0.6, 1.4, 'trayY', CX, -1.7, 0.7);
  const lp = new THREE.Group(); scene.add(lp); nb(2.9, 0.26, 2.0, 'steelB', 0, -0.98, 0, {parent: lp}); for (const s of [-1.55, 1.55]) nb(0.16, 1.0, 1.0, 'rackO', s, -0.6, 0.4, {parent: lp});

  // ── желоба к рейсам
  const ANG = Math.atan2(5, 6.5), CH = [[206, 'ТОКИО'], [214, 'ПАРИЖ']];
  for (const [x, name] of CH) { const g = new THREE.Group(); g.position.set(x, -18.6, -3.7); g.rotation.x = -ANG; scene.add(g); nb(2.6, 0.2, 7.4, 'cont', 0, 0, 0, {parent: g}); for (const s of [-1.35, 1.35]) nb(0.2, 0.5, 7.4, 'blue', s, 0.15, 0, {parent: g});
    sign(name, 5.6, 1.3, x, -15.0, -11.4, '#14202a', '#fbf3e2'); for (const s of [-2, 2]) nb(0.16, 13, 0.16, 'steelB', x + s, -21.8, -11.7); legs(x, -18.6, -2.6, 0.6); }
  // наш жёлоб — вдоль среза, вправо; за ним короткая лента к контейнеру
  { const A2 = Math.atan2(5, 7), g = new THREE.Group(); g.position.set(225.6, -18.62, 0); g.rotation.z = -A2; scene.add(g); nb(7.6, 0.2, 2.4, 'cont', 0, 0, 0, {parent: g}); for (const s of [-1.25, 1.25]) nb(7.6, 0.5, 0.2, 'blue', 0, 0.15, s, {parent: g}); for (let i = 0; i < 4; i++) nb(0.2, 0.06, 2.0, 'trayY', -2.7 + i * 1.8, 0.13, 0, {parent: g});
    legs(225.6, -19.0, 0, 0.8); nb(9.4, 0.3, 1.9, 'belt', 233.9, -21.15, 0); for (const s of [-1.05, 1.05]) nb(9.4, 0.5, 0.2, 'rail', 233.9, -21.1, s); for (const x of [231, 236]) legs(x, -21.3);
    sign('НЬЮ-ЙОРК', 5.6, 1.3, 230.5, -14.6, -3.2, '#f4b92e', '#23262d'); for (const s of [-2, 2]) nb(0.16, 12.6, 0.16, 'steelB', 230.5 + s, -7.7, -3.35); }
  nb(40, 0.3, 2.2, 'belt', 212, -21.15, -9); for (const s of [-1.2, 1.2]) nb(40, 0.5, 0.2, 'rail', 212, -21.05, -9 + s); for (let x = 194; x < 232; x += 6) nb(0.4, 6.6, 1.8, 'steelB', x, -24.7, -9);
  nb(8.4, 0.5, 5.4, 'colm', 243.2, -21.5, -0.2); for (const s of [-3.2, 3.2]) nb(0.6, 6, 4, 'steelB', 243.2 + s, -24.8, -0.2);
  { const im = inst(rbox(1.5, 1.0, 0.75, 0.12), white, 7); for (let i = 0; i < 7; i++) { put(im, i, 195 + i * 3.1, -20.5, -9, 0, 0.25 * (hash3(i, 1, 4) - 0.5), 0); im.setColorAt(i, BC[(i * 3) % 8]); } }

  // ── контейнер (начало координат = место чемодана внутри)
  const cont = new THREE.Group(); scene.add(cont); { const p = {parent: cont}; nb(5.0, 0.22, 3.6, 'cont', 1.2, -0.72, 0, p); nb(5.0, 0.2, 3.6, 'cont', 1.2, 2.9, 0, p); nb(5.0, 3.5, 0.18, 'cont', 1.2, 1.1, -1.75, p); nb(0.18, 3.5, 3.6, 'cont', 3.66, 1.1, 0, p);
    for (const [X, Z] of [[-1.25, 1.75], [3.65, 1.75], [-1.25, -1.75]]) nb(0.24, 3.8, 0.24, 'rail', X, 1.1, Z, p); nb(5.1, 0.24, 0.24, 'rail', 1.2, 2.9, 1.75, p); nb(5.1, 0.24, 0.24, 'rail', 1.2, -0.72, 1.75, p); nb(5.0, 0.4, 0.06, 'blue', 1.2, 2.55, 1.85, p);
    [[1.9, 0, 0.2, 0], [2.7, 0, -0.9, 3], [0.2, 0, -1.1, 5], [1.7, 1.05, 0.1, 1], [2.8, 1.0, -0.6, 7], [0.4, 1.12, -1.0, 2]].forEach(([X, Y, Z, c]) => { const m = new THREE.Mesh(rbox(1.5, 0.98, 0.72, 0.12), new THREE.MeshStandardMaterial({color: BC[c], flatShading: true, roughness: 1})); m.position.set(X, Y - 0.06, Z); m.receiveShadow = true; cont.add(m); }); }

  // ── герой: красный чемодан. Корпус плавно просвечивает (xr), внутри — вещи
  const shell = []; const mk = (role, o = {}) => { const m = K.M(role).clone(); m.transparent = true; Object.assign(m, o); m.userData.c0 = m.color.clone(); shell.push(m); return m; };
  const mR = mk('caseR'), mD = mk('caseD'), mC = mk('cream'), mY = mk('trayY'), mB = mk('dark');
  const makeCase = (withTag) => { const g = new THREE.Group(); scene.add(g); const p = (material, o = {}) => ({parent: g, material, r: 0.05, ...o});
    box(1.6, 1.02, 0.6, 'x', 0, 0.02, 0, p(mR, {r: 0.13})); for (const x of [-0.56, -0.28, 0, 0.28, 0.56]) box(0.09, 0.9, 0.68, 'x', x, 0.02, 0, p(mD, {r: 0.03}));
    box(0.1, 1.06, 0.12, 'x', 0.72, 0.02, 0, p(mB)); for (const s of [-1, 1]) for (const x of [-0.62, 0.62]) cyl(0.09, 0.09, 0.1, 'x', x, -0.5, s * 0.2, {parent: g, material: mB, seg: 10, rot: [Math.PI / 2, 0, 0]});
    add(new THREE.TorusGeometry(0.2, 0.045, 6, 14, Math.PI), 'x', 0.1, 0.53, 0, {parent: g, material: mB});
    cyl(0.17, 0.17, 0.02, 'x', -0.42, 0.22, 0.36, {parent: g, material: mY, seg: 16, rot: [Math.PI / 2, 0, 0], cast: false}); return g; };
  const tagM = new THREE.MeshBasicMaterial({transparent: true, side: THREE.DoubleSide});
  const hero = makeCase();
  // ярлык со штрихкодом (на ручке, свисает спереди)
  { const cv = document.createElement('canvas'); cv.width = 96; cv.height = 224; const c = cv.getContext('2d'); c.fillStyle = '#fffdf6'; c.fillRect(0, 0, 96, 224); c.fillStyle = '#1b1b1f'; c.font = 'bold 40px sans-serif'; c.textAlign = 'center'; c.fillText('JFK', 48, 48);
    let y = 66; const r = rnd(12); while (y < 206) { const h = 3 + Math.floor(r() * 3) * 3; c.fillRect(12, y, 72, h); y += h + 4 + Math.floor(r() * 2) * 3; }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; tagM.map = tx; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.84), tagM); m.position.set(0.14, 0.12, 0.42); m.rotation.z = 0.06; hero.add(m); }
  const inside = new THREE.Group(); hero.add(inside); { const xm = (c) => new THREE.MeshStandardMaterial({color: c, emissive: c, emissiveIntensity: 0.85, flatShading: true}), I = (geo, c, x, y, z, r = [0, 0, 0]) => { const m = new THREE.Mesh(geo, xm(c)); m.position.set(x, y, z); m.rotation.set(...r); inside.add(m); return m; };
    I(rbox(0.52, 0.16, 0.18, 0.06), '#f08a2a', -0.42, -0.34, 0.08); I(rbox(0.22, 0.26, 0.16, 0.05), '#f08a2a', -0.26, -0.22, 0.08); I(rbox(0.5, 0.15, 0.16, 0.06), '#d9701c', -0.4, -0.34, -0.14);
    I(rbox(0.36, 0.26, 0.16, 0.04), '#1f6fc8', 0.12, -0.28, 0.05); I(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 14), '#123f86', 0.12, -0.28, 0.16, [Math.PI / 2, 0, 0]); I(new THREE.CylinderGeometry(0.09, 0.09, 0.5, 12), '#2aa36b', 0.5, -0.14, 0.05); I(new THREE.CylinderGeometry(0.04, 0.05, 0.16, 10), '#2aa36b', 0.5, 0.18, 0.05);
    for (let i = 0; i < 3; i++) I(rbox(0.62, 0.11, 0.36, 0.05), ['#7cc4d8', '#f0b25a', '#9ad0a8'][i], -0.36, 0.04 + i * 0.125, 0); I(new THREE.TorusGeometry(0.13, 0.03, 6, 16), '#1f6fc8', 0.06, 0.2, 0.08); I(new THREE.TorusGeometry(0.13, 0.03, 6, 16), '#1f6fc8', 0.3, 0.2, 0.08); }
  // «чемодан без ярлыка»
  const ghost = new THREE.Group(); scene.add(ghost); box(1.5, 1.0, 0.62, 'blue', 0, 0, 0, {parent: ghost, r: 0.13}); for (const x of [-0.45, 0, 0.45]) box(0.08, 0.9, 0.68, 'counter', x, 0, 0, {parent: ghost, r: 0.03}); add(new THREE.TorusGeometry(0.2, 0.045, 6, 14, Math.PI), 'dark', 0, 0.5, 0, {parent: ghost});
  const tray = new THREE.Group(); scene.add(tray); box(2.3, 0.2, 1.7, 'trayY', 0, -0.76, 0, {parent: tray, r: 0.05}); for (const s of [-1, 1]) { box(2.3, 0.42, 0.14, 'trayY', 0, -0.52, s * 0.82, {parent: tray, r: 0.05}); box(0.14, 0.42, 1.6, 'trayD', s * 1.12, -0.52, 0, {parent: tray, r: 0.05}); } nb(0.42, 0.22, 0.05, 'dark', -0.75, -0.52, 0.91, {parent: tray});

  const clouds = [cloud(sky, -90, 92, -260, 8, 1), cloud(sky, 30, 104, -280, 9, 2), cloud(sky, 130, 86, -260, 7, 3)];
  const slope = (s) => { if (s >= SLIFT - 0.8 || s > 900) return 0; const a = posAt(Math.max(0, s - 0.7)), b = posAt(s + 0.7); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  const AZ = Math.atan2(5, 7), S72 = sAtX(72), cR = new THREE.Color('#9fdcf2');

  const animate = (q) => {
    const t = q.t ?? 0, s = q.s ?? 0, B = posAt(s);
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.4 + 0.1 * i); });
    if (sun) { sun.position.x += B[0]; sun.position.y += B[1]; sun.position.z += B[2]; sun.target.position.set(B[0], B[1] - 2, B[2] - 2); }
    // чемодан
    const tl = q.tilt ?? 0; hero.position.set(...B); const off = s >= SCHUTE - 0.01 && s < 900 ? (s > SCHUTE + 0.02 ? sm((SCHUTE + 8.6 - s) / 1.4) : tl) : 0;
    hero.rotation.set(0, 0, s >= SCHUTE - 0.01 && s < 900 ? -AZ * off : slope(s));
    if (s >= 3000) hero.rotation.y = 0;
    // рентген: корпус просвечивает внутри машины
    const xr = s < 900 ? sm((B[0] - 80.6) / 1.4) * sm((90.2 - B[0]) / 1.4) : 0; shell.forEach((m) => { m.opacity = 1 - 0.84 * xr; m.color.copy(m.userData.c0).lerp(cR, xr); }); tagM.opacity = 1 - 0.65 * xr; inside.visible = xr > 0.02;
    // лоток
    const st = Math.min(SCHUTE, Math.max(STRAY, s)), Tp = posAt(st); tray.position.set(...Tp); tray.rotation.set(0, 0, s < 900 && s >= SCHUTE - 0.01 ? -AZ * tl : slope(st)); tray.visible = s < 900;
    // лифт стеллажа
    const onL = s > SLIFT - 0.01 && s < SBACK; lp.position.set(CX, onL ? B[1] : -15.4, 0);
    // полосы на ленте едут вместе с чемоданом
    const u0 = s < 900 ? s : s >= 3000 ? 40 - (s - 3000) : 0; for (let i = 0; i < NS; i++) { const c0 = Math.min(u0, SB - 40), k = Math.floor((c0 - 48) / 1.8) + i, si = k * 1.8 + (((u0 % 1.8) + 1.8) % 1.8); if (si < 0.2 || si > SB - 0.2) put(stripe, i, 0, -50, 0); else { const p = posAt(si); put(stripe, i, p[0], p[1] - 0.565, 0, 0, 0, slope(si)); } } stripe.instanceMatrix.needsUpdate = true;
    // шторка
    const dir = s >= 3000 ? -1 : 1, d = (B[0] - 3.1) * dir + 0.8, near = s < 900 || s >= 3000;
    strips.forEach((g, i) => { const dd = d - 0.03 * Math.abs(i - 3); let a = 0; if (near && dd > 0) a = dd < 2.0 ? 0.98 * sm(dd / 1.0) : 0.98 * Math.exp(-(dd - 2.0) * 0.8) * Math.cos((dd - 2.0) * 1.6 + 0.15 * i * Math.min(1, dd - 2)); g.rotation.z = a * dir; });
    // фоновые лотки
    let k = 0; TR.forEach((r, j) => { for (let i = 0; i < NB; i++, k++) { const x = TX0 + ((((i + 0.6 * hash3(i, j, 1)) * TL / NB + t * r.v) % TL) + TL) % TL, e = Math.min(1, (x - TX0) / 2, (TX1 - x) / 2), sc = new THREE.Vector3(1, 1, 1).multiplyScalar(Math.max(1e-3, e)); put(trayI, k, x, r.y + 0.05, r.z, 0, 0, 0, sc); put(bagI, k, x, r.y + 0.65, r.z, 0, 0, 0, hash3(i, j, 7) > 0.15 ? sc : zero); } }); trayI.instanceMatrix.needsUpdate = true; bagI.instanceMatrix.needsUpdate = true;
    // сканер
    const la = s < 900 ? sm((B[0] - 52.4) / 0.8) * sm((57.2 - B[0]) / 0.8) : 0; lasM.opacity = 0.85 * la; lasers.forEach((m, i) => { m.visible = la > 0.02; const a = LP[i], b = [B[0] + 0.15 + (i - 3) * 0.1 * Math.sin(t * 5 + i), B[1] + 0.35 - 0.6 * ((t * 1.3 + i * 0.14) % 1), B[2] + 0.36], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.scale.set(L, 1, 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(dx / L, dy / L, dz / L)); });
    lampG.visible = s < 900 && B[0] > 55.3;
    // чемодан без ярлыка: идёт впереди и сворачивает
    const gs = s + 10, gt = gs - S72; ghost.visible = s < 200 && s > 30; if (gt <= 0) { const p = posAt(gs); ghost.position.set(...p); ghost.rotation.set(0, 0, slope(gs)); } else { ghost.position.set(72, -13.45, -Math.min(9, gt * 1.15)); ghost.rotation.set(0, 0.5 * sm(gt / 2), 0); }
    const pk = sm((gt + 1.2) / 1.0) * sm((5 - gt) / 2); pusher.position.set(70.7 + 0.3 * pk, -13.4, 1.6 - 1.2 * pk);
    // контейнер, погрузчик, самолёт
    if (s < 1000) cont.position.set(241.5, -20.4, 0); else if (s < 2000) cont.position.set(...B); else cont.position.set(340, -60, 0);
    const py = s >= 1000 && s < 2000 ? B[1] - 1.08 : 1.52; plat.position.y = py; sci.forEach(([m, sg]) => { const h = Math.max(0.1, py - 1.6), a = Math.asin(Math.min(0.95, h / 6.4)); m.scale.x = 6.2; m.position.y = 1.5 + h / 2; m.rotation.z = a * sg; });
    const f = q.fly ?? 0; PL.position.set(366 + 210 * f * f, 42 * sm((f - 0.45) / 0.55) * f, -16); PL.rotation.z = 0.2 * sm((f - 0.38) / 0.3); door.visible = s < 2000; lift.visible = s < 2000;
    hero.visible = !(s >= 1000 && s < 2000 && B[2] < -9.6); cont.visible = !(s >= 1000 && s < 2000 && B[2] < -11.8);
  };
  animate({t: 0, s: 2});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
