// @ts-nocheck
// Мир «Топ-5 рекордов смерчей» (15.12, «Минута знаний!»): равнина Оклахомы под суперячейкой, 1 ед. ≈ 1 м у фермы.
// Дорога вдоль x (z=0), железная дорога (z=−50) с тремя вагонами, ферма (дом, амбар, силос, ветряк-насос), фургон с радаром.
// Смерч F (воронка из двух оболочек со спиральными полосами + пыль и обломки у земли + вращающееся «стенное» облако),
// малый смерч G (для сравнения), клин W — №1 Эль-Рино (широкий, почти цилиндр) с жёлтой линейкой «4,2 км».
// q: t, fx,fz,fw (центр и радиус у земли), fon (0..1 — воронка опускается из тучи), gon (малый смерч), won (клин 0..1, растёт вширь),
//    ruler (линейка 0..1), carX (машина на дороге), lift (вагон летит 0..1), roof (крыша дома улетает 0..1), many (вспышка 0..1 — смерчи на горизонте),
//    mech (стрелки тёплый/холодный 0..1), tilt (вихрь встаёт 0..1), dish (радар повернулся к смерчу 0..1)
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise} from '../kit';

export const NEAR = 2;
const CB = 200; // низ тучи
const WC = [0, -260]; // клин №1
const WR = 55; // радиус клина у земли
const GP = [100, -262]; // малый смерч
const TRK = -50; // ж/д
const HOUSE = [-40, -30];
const TRUCK = [12, 13];
const COACH = 75;
export function S(x, z) {
  const near = sm((Math.hypot(x, z + 30) - 120) / 160);
  return (0.06 + near) * (1.8 * vnoise(x * 0.008, 1, z * 0.008) + 0.8 * vnoise(x * 0.03, 2, z * 0.03)) + 0.4 + 0.03 * Math.sin(x * 0.37) * Math.sin(z * 0.29);
}
export const T = {
  wedge: [WC[0] - 30, 60, WC[1] + WR], wedgeTop: [WC[0], 150, WC[1] + WR], small: [GP[0], 40, GP[1]],
  rulerL: [WC[0] - WR, 4, WC[1] + WR + 12], rulerR: [WC[0] + WR, 4, WC[1] + WR + 12], rulerM: [WC[0], 6, WC[1] + WR + 12],
  car: [20, 2.2, -120], path5: [-10, 60, -160], road: [-30, 0.4, -120],
  coach: [COACH, 3, TRK + 24], track: [COACH + 20, 1, TRK],
  many: [0, 60, -330], manyL: [-150, 40, -360],
  warm: [-90, 30, -180], cold: [80, 172, -180], spin: [0, 100, -180],
  house: [HOUSE[0], 6, HOUSE[1]], roof: [HOUSE[0], 9, HOUSE[1]], truck: [TRUCK[0], 4.5, TRUCK[1]], f2: [-40, 40, -75],
};
export const ORBITS = {
  hook: {c: [WC[0], 80, WC[1]], r: [430, 380], h: [-60, -56], a: [-40, 30], fov: 42},
  mid: {c: [-30, 12, -30], r: [80, 62], h: [22, 10], a: [62, -28], fov: 42},
  fin: {c: [WC[0], 80, WC[1]], r: [380, 430], h: [-56, -60], a: [30, -40], fov: 42},
};
const oEnd = (o) => { const a = o.a[1] * Math.PI / 180; return {pos: [o.c[0] + o.r[1] * Math.sin(a), o.c[1] + o.h[1], o.c[2] + o.r[1] * Math.cos(a)], look: [...o.c], fov: o.fov}; };
export const CAMS = {
  hookEnd: oEnd(ORBITS.hook), midEnd: oEnd(ORBITS.mid),
  wide: {pos: [70, 12, 70], look: [40, 70, -260], fov: 42},
  wideB: {pos: [64, 11, 62], look: [40, 72, -260], fov: 42},
  wide2: {pos: [60, 10, 40], look: [20, 55, -200], fov: 42},
  st5a: {pos: [-6, 20, 100], look: [-8, 46, -150], fov: 42},
  st5b: {pos: [8, 21, 100], look: [6, 46, -150], fov: 42},
  st4: {pos: [112, 9, 18], look: [70, 14, -48], fov: 42},
  st4b: {pos: [104, 7, 10], look: [72, 9, -36], fov: 42},
  many: {pos: [10, 34, 70], look: [0, 55, -330], fov: 42},
  many2: {pos: [-10, 30, 60], look: [-20, 50, -330], fov: 42},
  mech: {pos: [0, 22, 130], look: [0, 105, -180], fov: 44},
  mech2: {pos: [-8, 18, 110], look: [-6, 92, -180], fov: 44},
  st2: {pos: [6, 7, 34], look: [-38, 14, -48], fov: 42},
  st2b: {pos: [2, 6, 26], look: [-40, 11, -42], fov: 42},
  st1: {pos: [10, 16, 190], look: [0, 70, -260], fov: 42},
  st1b: {pos: [6, 12, 120], look: [0, 75, -260], fov: 42},
  dbg: {pos: [0, 120, 60], look: [0, 0, -60], fov: 60},
  cover: {pos: [40, 10, 90], look: [10, 70, -260], fov: 42},
};
const arrowGeo = (len, w) => { const s = new THREE.Shape(), hw = w / 2, hl = w * 1.1; s.moveTo(0, -hw * 0.45); s.lineTo(len - hl, -hw * 0.45); s.lineTo(len - hl, -hw); s.lineTo(len, 0); s.lineTo(len - hl, hw); s.lineTo(len - hl, hw * 0.45); s.lineTo(0, hw * 0.45); s.closePath(); return new THREE.ShapeGeometry(s); };

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 240; scene.fog.far = 610; }
  const K = makeKit(scene, {wheat: '#c9b26a', asph: '#4e535e', line: '#f2d24a', ballast: '#8d877c', railM: '#6d6a66', sleeper: '#5a4232', coach: '#2f5a48', coachR: '#3a3d42', coachT: '#d9c79a',
    hwall: '#efe6d4', hroof: '#6a4a3a', barn: '#a8392e', barnT: '#f1ebdf', silo: '#c9ccd0', siloT: '#9aa3ac', pole: '#8a6a4c', mill: '#b8bec6', hay: '#d8b860',
    truckB: '#f2f0ea', truckC: '#c8402e', dish: '#e8ecef', funA: '#5c5853', funB: '#8a8379', dust: '#8a6c52', dustL: '#a89a86', dirtR: '#a68d6c', debris: '#4a3e34', stormA: '#59626c', stormB: '#737c85', stormC: '#9aa1a8',
    arrowW: '#f2924a', arrowC: '#5a9ae8', arrowY: '#ffe08a', tapeY: '#ffd23a', dark: '#33302c', carBody: '#3f7fae'});
  const {add, box, cyl, blob, M} = K;

  // ── равнина: полосы полей (цвет вершин)
  { const X0 = -460, X1 = 460, Z0 = 220, Z1 = -560, s = 6, nx = (X1 - X0) / s, nz = (Z0 - Z1) / s, P = [], C = [], I = [], c = new THREE.Color();
    const cols = ['#c9b26a', '#7d9a52', '#8a6a4c', '#b9a45e', '#6f8f4a', '#a8945a'].map((h) => new THREE.Color(h)), far = new THREE.Color('#8c9480');
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X0 + i * s, z = Z0 - j * s, y = S(x, z); P.push(x, y, z);
      const fi = Math.abs(Math.floor((x + 1000) / 70) * 7 + Math.floor((z + 1000) / 90) * 3) % 6;
      c.copy(cols[fi]).lerp(new THREE.Color('#ffffff'), 0.05 * vnoise(x * 0.05, 3, z * 0.05)).lerp(far, sm((-z - 250) / 260) * 0.6); C.push(c.r, c.g, c.b); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, cc = a + nx + 1, d = cc + 1; I.push(a, cc, b, b, cc, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { const ix = g.index.array; for (let k = 0; k < ix.length; k += 3) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; } g.computeVertexNormals(); }
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1})); m.receiveShadow = true; scene.add(m); }

  // ── дорога и разметка, ж/д
  box(920, 0.4, 9, 'asph', 0, 0.5, 0, {r: 0.05, cast: false});
  for (let x = -200; x <= 200; x += 10) box(4, 0.06, 0.35, 'line', x, 0.72, 0, {r: 0.01, cast: false});
  box(330, 0.4, 6, 'dirtR', 0, 0.5, -120, {r: 0.1, cast: false});
  box(920, 0.6, 5, 'ballast', 0, 0.55, TRK, {r: 0.2, cast: false});
  for (const dz of [-0.75, 0.75]) box(920, 0.22, 0.22, 'railM', 0, 0.97, TRK + dz, {r: 0.03, cast: false});
  for (let x = -20; x <= 170; x += 1.6) box(0.35, 0.14, 2.6, 'sleeper', x, 0.88, TRK, {r: 0.02, cast: false});
  // столбы ЛЭП вдоль дороги
  for (let x = -300; x <= 300; x += 40) { if (x > 30 && x < 140) continue; cyl(0.18, 0.24, 9, 'pole', x, 4.5, -7, {seg: 6}); box(2.6, 0.2, 0.2, 'pole', x, 8.4, -7, {r: 0.03}); }

  // ── вагоны
  const coachTex = (() => { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const c = cv.getContext('2d');
    c.fillStyle = '#2f5a48'; c.fillRect(0, 0, 512, 128); c.fillStyle = '#d9c79a'; c.fillRect(0, 22, 512, 10); c.fillRect(0, 96, 512, 6);
    c.fillStyle = '#33415a'; for (let i = 0; i < 12; i++) c.fillRect(22 + i * 40, 40, 26, 34); c.fillStyle = '#26332b'; c.fillRect(4, 36, 14, 60); c.fillRect(494, 36, 14, 60);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const mkCoach = (x) => { const o = new THREE.Group(); o.position.set(x, 3.1, TRK); scene.add(o); const g = new THREE.Group(); g.position.y = -2.75; o.add(g);
    const side = new THREE.MeshStandardMaterial({map: coachTex, roughness: 0.8, flatShading: true}), plain = M('coach');
    const body = new THREE.Mesh(new THREE.BoxGeometry(24, 3.4, 3.1), [plain, plain, M('coachR'), plain, side, side]); body.position.y = 2.75; body.castShadow = body.receiveShadow = true; g.add(body);
    box(23.6, 0.5, 2.6, 'coachR', 0, 4.65, 0, {parent: g, r: 0.25}); box(24.2, 0.3, 2.2, 'dark', 0, 0.98, 0, {parent: g, r: 0.05});
    for (const bx of [-8.5, 8.5]) for (const s of [-0.75, 0.75]) for (const wx of [-1, 1]) cyl(0.42, 0.42, 0.2, 'dark', bx + wx, 0.62 + 0.25, s, {parent: g, seg: 10, rot: [Math.PI / 2, 0, 0]});
    return o; };
  mkCoach(COACH - 25.5); const flyer = mkCoach(COACH); mkCoach(COACH + 25.5);
  // след на земле, где упал вагон
  const scar = new THREE.Mesh(new THREE.PlaneGeometry(26, 5), new THREE.MeshStandardMaterial({color: '#6b5440', roughness: 1, transparent: true, opacity: 0.85, depthWrite: false})); scar.rotation.x = -Math.PI / 2; scar.position.set(COACH, S(COACH, TRK + 24) + 0.3, TRK + 24); scar.renderOrder = 2; scene.add(scar);

  // ── ферма: дом с отлетающей крышей, амбар, силос, ветряк, тюки, деревья, забор
  const hg = new THREE.Group(); hg.position.set(HOUSE[0], 0.4, HOUSE[1]); scene.add(hg);
  const winTex = (() => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d'); c.fillStyle = '#efe6d4'; c.fillRect(0, 0, 256, 128);
    c.fillStyle = '#c9bfa9'; for (let y = 6; y < 128; y += 10) c.fillRect(0, y, 256, 2); c.fillStyle = '#ffffff'; for (const x of [28, 98, 168]) c.fillRect(x - 4, 36, 44, 56); c.fillStyle = '#3a4a62'; for (const x of [28, 98, 168]) c.fillRect(x, 40, 36, 48);
    c.fillStyle = '#7a4a30'; c.fillRect(220, 44, 26, 84); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  { const wm = new THREE.MeshStandardMaterial({map: winTex, roughness: 1, flatShading: true}), pl = M('hwall');
    const b = new THREE.Mesh(new THREE.BoxGeometry(12, 5, 8), [pl, pl, pl, pl, wm, wm]); b.position.y = 2.75; b.castShadow = b.receiveShadow = true; hg.add(b);
    box(12.6, 0.5, 8.6, 'stone', 0, 0.25, 0, {parent: hg, r: 0.05}); box(4, 0.25, 2.4, 'wood', 0, 0.55, 5.2, {parent: hg}); }
  const roof = new THREE.Group(); roof.position.set(0, 5.25, 0); hg.add(roof);
  for (const s of [-1, 1]) { const p = box(13, 0.35, 5.2, 'hroof', 0, 1.5, s * 2.1, {parent: roof, r: 0.05}); p.rotation.x = s * 0.62; }
  { const tri = new THREE.Shape(); tri.moveTo(-4, 0); tri.lineTo(4, 0); tri.lineTo(0, 2.9); tri.closePath(); for (const s of [-1, 1]) { const m = add(new THREE.ShapeGeometry(tri), 'hwall', s * 5.95, 0, 0, {parent: roof, mat: {side: THREE.DoubleSide}}); m.rotation.y = Math.PI / 2; } }
  box(0.9, 2.4, 0.9, 'brick', 3, 3.2, -1, {parent: roof, r: 0.05});
  // амбар
  { const bg = new THREE.Group(); bg.position.set(-64, 0.3, -40); bg.rotation.y = 0.25; scene.add(bg);
    box(12, 7, 18, 'barn', 0, 3.5, 0, {parent: bg, r: 0.05});
    for (const s of [-1, 1]) { const a = box(0.4, 4.2, 18.6, 'roof', s * 4.6, 8.4, 0, {parent: bg, r: 0.05}); a.rotation.z = -s * 0.75; const b = box(0.4, 3.6, 18.6, 'roof', s * 1.5, 10.6, 0, {parent: bg, r: 0.05}); b.rotation.z = -s * 1.25; }
    box(5, 5, 0.3, 'barnT', 0, 2.6, 9.05, {parent: bg, r: 0.04}); box(4.4, 4.4, 0.32, 'barn', 0, 2.6, 9.1, {parent: bg, r: 0.04});
    for (const s of [-1, 1]) { const d = box(0.3, 6, 0.34, 'barnT', 0, 2.6, 9.15, {parent: bg, r: 0.02}); d.rotation.z = s * 0.78; } }
  // силос
  cyl(3.2, 3.2, 16, 'silo', -79, 8, -30, {seg: 16}); add(new THREE.SphereGeometry(3.3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 'siloT', -79, 16, -30);
  for (let y = 2; y < 16; y += 3) cyl(3.28, 3.28, 0.25, 'siloT', -79, y, -30, {seg: 16});
  // ветряк-насос
  const rotor = new THREE.Group(); { const mx = -22, mz = -48; for (const [dx, dz] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) { const l = box(0.18, 13, 0.18, 'mill', mx + dx * 0.55, 6.4, mz + dz * 0.55, {r: 0.02}); l.rotation.z = -dx * 0.1; l.rotation.x = dz * 0.1; }
    rotor.position.set(mx, 13.2, mz + 0.6); scene.add(rotor); for (let i = 0; i < 14; i++) { const b = box(0.5, 2.6, 0.05, 'mill', 0, 1.6, 0, {parent: new THREE.Group(), r: 0.01}); const p = new THREE.Group(); p.add(b); p.rotation.z = i / 14 * Math.PI * 2; rotor.add(p); }
    box(0.4, 0.4, 3, 'mill', mx, 13.2, mz - 0.8, {r: 0.05}); }
  // тюки, деревья, забор
  { const rr = rnd(12); for (let i = 0; i < 14; i++) { const x = lerp(-150, -95, rr()), z = lerp(-20, -90, rr()); const m = cyl(0.9, 0.9, 1.4, 'hay', x, 1.25, z, {seg: 10, rot: [Math.PI / 2, rr() * 3, 0]}); }
    for (const [tx, tz, s] of [[-60, -62, 1.1], [-20, -64, 0.9], [-90, -55, 1.2], [-48, -58, 1.0], [-100, -20, 1.1], [-112, -35, 0.8], [140, -25, 1.0], [170, -80, 1.2], [-150, -8, 1.1]]) { const t = K.tree(0, 0, 0, 9 * s, 3.6 * s, 800 + tx); t.g.position.set(tx, S(tx, tz), tz); }
    for (let x = -100; x <= -8; x += 4) box(0.2, 1.4, 0.2, 'pole', x, 0.7, -10, {r: 0.03, cast: false});
    for (const h of [0.6, 1.2]) box(92, 0.1, 0.1, 'pole', -54, h, -10, {r: 0.02, cast: false}); }
  // фургон с радаром
  const dishG = new THREE.Group();
  { const tg = new THREE.Group(); tg.position.set(TRUCK[0], 0.4, TRUCK[1]); tg.rotation.y = 0.3; scene.add(tg);
    box(7, 3, 2.5, 'truckB', -0.8, 2.1, 0, {parent: tg, r: 0.12}); box(2.2, 2.2, 2.4, 'truckC', 3.7, 1.7, 0, {parent: tg, r: 0.15}); box(0.05, 1, 2, 'glassDark', 4.83, 2.1, 0, {parent: tg, r: 0.02, cast: false});
    for (const wx of [-2.8, 3.6]) for (const s of [-1, 1]) cyl(0.55, 0.55, 0.35, 'tyre', wx, 0.55, s * 1.15, {parent: tg, seg: 12, rot: [Math.PI / 2, 0, 0]});
    cyl(0.25, 0.3, 1.6, 'metal', -1.5, 4.3, 0, {parent: tg, seg: 8}); dishG.position.set(-1.5, 5.3, 0); tg.add(dishG);
    const d = add(new THREE.SphereGeometry(2.2, 18, 8, 0, Math.PI * 2, 0, 0.9), 'dish', 0, 0, 0, {parent: dishG, mat: {side: THREE.DoubleSide, rough: 0.5}}); d.rotation.z = Math.PI / 2; d.position.x = 1.4;
    cyl(0.08, 0.08, 1.6, 'dark', 0.9, 0, 0, {parent: dishG, seg: 5, rot: [0, 0, Math.PI / 2]}); }
  // машина
  const car = new THREE.Group(); car.position.set(0, 0.72, 2); scene.add(car);
  box(4.4, 0.7, 1.8, 'carBody', 0, 0.7, 0, {parent: car, r: 0.18}); box(2.4, 0.6, 1.62, 'carBody', -0.3, 1.32, 0, {parent: car, r: 0.18});
  for (const s of [-1, 1]) box(2.1, 0.42, 0.04, 'glassDark', -0.3, 1.34, s * 0.82, {parent: car, r: 0.02, cast: false});
  for (const wx of [-1.4, 1.4]) for (const s of [-1, 1]) cyl(0.38, 0.38, 0.26, 'tyre', wx, 0.38, s * 0.82, {parent: car, seg: 12, rot: [Math.PI / 2, 0, 0]});

  // ── туча-суперячейка: нижний слой + наковальня
  { const rr = rnd(55); const puff = (x, y, z, r, role, sy = 0.5) => add(blob(r, 600 + Math.round(x + z), 0.12, 1.1, 1.3, sy, 1.1, 2), role, x, y, z, {cast: false, recv: false, mat: {smooth: true, emissive: true, ei: 0.3}});
    for (let i = 0; i < 46; i++) puff(lerp(-420, 420, rr()), CB + 18 + rr() * 20, lerp(-80, -520, rr()), 50 + rr() * 30, i % 3 ? 'stormA' : 'stormB');
    for (let i = 0; i < 14; i++) puff(lerp(-420, 420, rr()), CB + 70 + rr() * 50, lerp(-420, -540, rr()), 70 + rr() * 30, i % 2 ? 'stormB' : 'stormC', 0.6);
    for (let i = 0; i < 10; i++) puff(lerp(-300, 300, rr()), CB + 30 + rr() * 20, lerp(40, -60, rr()), 40 + rr() * 20, 'stormB', 0.35); }

  // ── воронка: две оболочки со спиральными полосами
  const mkFun = (seg = 28, rows = 30) => {
    const mk = (role, op, ei, light) => { const g = new THREE.CylinderGeometry(1, 1, 1, seg, rows, true); g.translate(0, 0.5, 0);
      const p = g.attributes.position, C = [], c = new THREE.Color(), a0 = new THREE.Color(K.pal?.[role] ?? (role === 'funA' ? '#5c5853' : '#8a8379')), a1 = a0.clone().lerp(new THREE.Color(light), 0.75);
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), an = Math.atan2(z, x); const v = 0.5 + 0.5 * Math.sin(an * 3 + y * 14); c.copy(a0).lerp(a1, v * v); C.push(c.r, c.g, c.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.userData.base = p.array.slice();
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: false, roughness: 1, transparent: true, opacity: op, depthWrite: op > 0.9, side: THREE.DoubleSide, emissive: '#2a2622', emissiveIntensity: ei}));
      m.frustumCulled = false; return m; };
    const grp = new THREE.Group(); scene.add(grp); const inner = mk('funA', 0.94, 0.25, '#a59c90'), outer = mk('funB', 0.42, 0.4, '#d8cdbd'); inner.renderOrder = 5; outer.renderOrder = 6; grp.add(inner, outer);
    // пыль у земли
    const rr = rnd(seg * 7); const skirt = mk('dustL', 0.38, 0.35, '#e2d6c2'); skirt.renderOrder = 7; grp.add(skirt);
    { const p = skirt.geometry.attributes.position, b = skirt.geometry.userData.base; for (let i = 0; i < p.count; i++) { const u = b[i * 3 + 1], r = 1 - 0.45 * u * u; p.setXYZ(i, b[i * 3] * r, u, b[i * 3 + 2] * r); } skirt.geometry.userData.base = p.array.slice(); p.needsUpdate = true; skirt.geometry.computeVertexNormals(); }
    // обломки
    const N = 90, dg = new THREE.TetrahedronGeometry(1, 0), deb = new THREE.InstancedMesh(dg, M('debris'), N); deb.frustumCulled = false; grp.add(deb);
    const dd = []; for (let i = 0; i < N; i++) dd.push({a: rr() * 6.28, h: rr(), r: 0.8 + rr() * 0.9, s: 0.25 + rr() * 0.6, w: 1 + rr() * 1.5});
    const o = new THREE.Object3D();
    const set = (x, z, rb, rt, H, on, t, prof = 2.2, bend = 0) => {
      grp.visible = on > 0.004; if (!grp.visible) return; grp.position.set(x, S(x, z), z);
      for (const [m, k] of [[inner, 1], [outer, 1.18]]) { const p = m.geometry.attributes.position, b = m.geometry.userData.base;
        for (let i = 0; i < p.count; i++) { const u = b[i * 3 + 1]; const y = H * (1 - (1 - u) * on); const v = y / H; const tip = lerp(0.12 + 0.88 * sm(u / 0.3), 1, sm((on - 0.88) / 0.12)); const r = (rb + (rt - rb) * Math.pow(v, prof)) * k * tip * (1 + 0.025 * Math.sin(v * 9 + t * 2));
          const bx = bend * Math.sin(v * Math.PI) * (1 - v * 0.3); p.setXYZ(i, b[i * 3] * r + bx, y, b[i * 3 + 2] * r); }
        p.needsUpdate = true; m.geometry.computeVertexNormals(); m.rotation.y = t * (k > 1 ? 1.6 : 2.4); }
      const g0 = sm((on - 0.85) / 0.15);
      skirt.visible = g0 > 0.02; { const rs = rb * 1.25 + Math.min(rb, 14) * 0.9; skirt.scale.set(rs * (0.4 + 0.6 * g0), Math.min(rb, 14) * 1.4 * g0 + 0.1, rs * (0.4 + 0.6 * g0)); skirt.rotation.y = t * 1.1; }
      deb.visible = g0 > 0.02; for (let i = 0; i < N; i++) { const d = dd[i]; const hh = (d.h + t * 0.12 * d.w) % 1; const a = d.a + t * 2.6 * d.w; const r = rb * d.r * (1 + hh * 1.6);
        o.position.set(Math.cos(a) * r, hh * Math.min(H * 0.35, rb * 5), Math.sin(a) * r); o.rotation.set(t * d.w * 3, a, t * 2); o.scale.setScalar(Math.min(1.2, Math.max(0.3, rb * 0.04)) * d.s * g0 * 1.6); o.updateMatrix(); deb.setMatrixAt(i, o.matrix); }
      deb.instanceMatrix.needsUpdate = true; };
    return set; };
  const F = mkFun(), G = mkFun(18, 18), W = mkFun(36, 30);
  // стенное облако под тучей над смерчем (вращается)
  const mkWall = () => { const g = new THREE.Group(); scene.add(g); const rr = rnd(77);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; add(blob(1, 950 + i, 0.15, 1.2, 1.3, 0.45, 1.3, 1), i % 2 ? 'stormA' : 'stormB', Math.cos(a) * 1.25, -0.1 - rr() * 0.2, Math.sin(a) * 1.25, {parent: g, cast: false, recv: false, mat: {smooth: true, emissive: true, ei: 0.28}}); }
    add(blob(1.6, 990, 0.12, 1.2, 1, 0.4, 1, 1), 'stormA', 0, 0, 0, {parent: g, cast: false, recv: false, mat: {smooth: true, emissive: true, ei: 0.26}}); return g; };
  const wF = mkWall(), wW = mkWall(), wG = mkWall();

  // ── вспышка 2011: смерчи на горизонте
  const many = []; { const rr = rnd(2011); for (let i = 0; i < 16; i++) { const set = mkFun(14, 14); const x = lerp(-330, 330, (i + rr() * 0.6) / 16), z = lerp(-300, -430, rr()); many.push({set, x, z, rb: 3 + rr() * 6, th: rr() * 0.9, b: (rr() - 0.5) * 30}); } }

  // ── механизм: тёплый снизу, холодный сверху, вихрь встаёт
  const mech = new THREE.Group(); scene.add(mech);
  const aw = add(arrowGeo(110, 22), 'arrowW', -130, 30, -180, {parent: mech, cast: false, recv: false, mat: {emissive: true, ei: 0.6, side: THREE.DoubleSide}});
  const ac = add(arrowGeo(110, 22), 'arrowC', 130, 172, -180, {parent: mech, cast: false, recv: false, mat: {emissive: true, ei: 0.6, side: THREE.DoubleSide}}); ac.rotation.z = Math.PI;
  const spin = new THREE.Group(); spin.position.set(0, 100, -180); scene.add(spin); const spinIn = new THREE.Group(); spin.add(spinIn);
  { const pts = []; for (let i = 0; i <= 160; i++) { const u = i / 160, a = u * Math.PI * 2 * 4.5; pts.push(new THREE.Vector3(lerp(-60, 60, u), Math.cos(a) * 15, Math.sin(a) * 15)); }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 320, 2.6, 8), 'arrowY', 0, 0, 0, {parent: spinIn, cast: false, recv: false, mat: {emissive: true, ei: 0.55}});
    const cn = add(new THREE.ConeGeometry(6.5, 12, 10), 'arrowY', 62, pts[160].y, pts[160].z, {parent: spinIn, cast: false, mat: {emissive: true, ei: 0.55}}); cn.rotation.z = -Math.PI / 2; }

  // ── линейка №1
  const ruler = new THREE.Group(); ruler.position.set(WC[0], 0, WC[1] + WR + 12); scene.add(ruler);
  const rbar = new THREE.Mesh(new THREE.BoxGeometry(1, 5, 4), M('tapeY', {emissive: true, ei: 0.45})); rbar.position.y = 4; ruler.add(rbar);
  const rEnds = [-1, 1].map((s) => { const m = box(3, 20, 4.2, 'tapeY', s * WR, 10, 0, {parent: ruler, r: 0.3, mat: {emissive: true, ei: 0.45}}); return m; });
  const rTicks = []; for (let i = 1; i < 10; i++) rTicks.push(box(1.4, i === 5 ? 11 : 8, 4.3, 'dark', -WR + WR * 2 * i / 10, 5, 0, {parent: ruler, r: 0.2, cast: false}));

  // ── анимация
  const animate = (q) => {
    const t = q.t ?? 0;
    const fx = q.fx ?? 0, fz = q.fz ?? -150, fw = q.fw ?? 10, fon = q.fon ?? 0;
    F(fx, fz, fw, fw * 1.8 + 10, CB, fon, t, 2.8, fw * 0.8);
    wF.visible = fon > 0.004; wF.position.set(fx, CB - 4, fz); { const k = sm(fon); wF.scale.set((fw * 3 + 28) * k + 0.01, (10 + fw * 0.4) * k + 0.01, (fw * 3 + 28) * k + 0.01); } wF.rotation.y = t * 0.25;
    const gon = q.gon ?? 0; G(GP[0], GP[1], 4.5, 16, CB, gon, t, 2.8, 6); wG.visible = gon > 0.004; wG.position.set(GP[0], CB - 4, GP[1]); { const k = sm(gon); wG.scale.set(30 * k + 0.01, 8 * k + 0.01, 30 * k + 0.01); } wG.rotation.y = t * 0.3;
    const won = q.won ?? 0, wr = lerp(14, WR, sm(q.wgrow ?? 1)); W(WC[0], WC[1], wr, wr * 1.7 + 22, CB, won, t * 0.5, 3.2, 0); wW.visible = won > 0.004; wW.position.set(WC[0], CB - 14, WC[1]); { const k = sm(won); wW.scale.set((wr * 2.1 + 40) * k + 0.01, 24 * k + 0.01, (wr * 2.1 + 40) * k + 0.01); } wW.rotation.y = t * 0.12;
    { const r = sm(q.ruler ?? 0); ruler.visible = r > 0.004; rbar.scale.x = Math.max(0.01, WR * 2 * r); rbar.position.x = -WR + WR * r; rEnds[0].visible = r > 0.004; rEnds[1].visible = r > 0.98; rTicks.forEach((m, i) => { m.visible = r > (i + 1) / 10; }); }
    car.position.x = q.carX ?? -60; car.position.z = q.carZ ?? 2; car.scale.setScalar((q.carZ ?? 2) < -50 ? 2.2 : 1); car.visible = (q.carX ?? -999) > -400;
    { const u = q.lift ?? 0, s = sm(u); const y = u > 0 ? 18 * Math.sin(Math.PI * Math.min(1, u * 1.05)) : 0; const wob = Math.sin(Math.PI * Math.min(1, u)); flyer.position.set(COACH + 3 * Math.sin(u * 3), lerp(3.1, 2.1, sm(u * 1.1)) + Math.max(0, y), TRK + 24 * s);
      flyer.rotation.set(-(Math.PI / 2) * sm(u * 1.05) - Math.sin(u * 7) * 0.5 * wob, 0.4 * Math.sin(u * 4) * wob, 0.25 * Math.sin(u * 5) * wob); scar.visible = u > 0.97; }
    { const u = q.roof ?? 0; roof.visible = u < 0.92; roof.position.set(-14 * sm(u), 5.25 + 30 * sm(u) + 3 * Math.sin(u * 9), -22 * sm(u)); roof.rotation.set(u * 5, u * 3, u * 2.5); }
    rotor.rotation.z = -t * (3 + 6 * Math.max(fon * 0.6, 0));
    dishG.rotation.y = lerp(0.2, 1.1, sm(q.dish ?? 0)) + 0.05 * Math.sin(t * 2); dishG.rotation.z = 0.35;
    { const m = q.many ?? 0; many.forEach((f) => { const on = sm((m - f.th) / 0.1); f.set(f.x, f.z, f.rb, f.rb * 1.2 + 5, CB, on, t + f.x, 3.5, f.b); }); }
    { const m = sm(q.mech ?? 0); mech.visible = m > 0.01; aw.position.x = -200 + 70 * m; ac.position.x = 200 - 70 * m; [aw, ac].forEach((a) => { a.material.transparent = true; a.material.opacity = m; });
      const ti = sm(q.tilt ?? 0); spin.visible = (q.spin ?? 0) > 0.01; spin.scale.setScalar(Math.max(0.01, sm(q.spin ?? 0))); spin.rotation.z = ti * Math.PI / 2; spinIn.rotation.x = t * 2.2; }
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
