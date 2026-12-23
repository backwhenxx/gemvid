// @ts-nocheck
// Мир «Флип» (23.12, «Хм, интересно!»). 1 ед. = 2 м. Корабль FLIP (108 м = 54 ед.) в открытом океане, постоянный разрез моря по z=0:
// срез воды спереди (градиент от светлого к тёмному), под ним видно хвост корабля. Ось корабля — локальная x: нос +x (до +8.5 = 17 м),
// хвост −x (до −45.5 = 91 м). Переворот — поворот вокруг точки у носа: rot 0 (лежит) → 1 (стоймя).
// q: t, rot (0..1), fill (0..1 вода в хвосте, видно при xray), xray (0..1 корпус хвоста прозрачный), air (стрелки воздуха), wave (0..1 высота волн, 1 = 10 м),
//    orb (0..1 точки-«орбиты» волн на срезе), boom (0..1 стрелы выдвинуты), ruler (0..1 рейка глубины), boat (0/1 обычное судно), tug (0/1 буксир с тросом)
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp} from '../kit';

export const NEAR = 0.6;
const cl = (v) => Math.min(1, Math.max(0, v));
const ZS = -3.2; // ось корабля
const BOW = 8.5, STERN = -45.5;
const KW = 0.18, KZ = 0.05; // волновое число
const WAVE = (A, x, z, t) => A * (0.62 * Math.sin(KW * x - 1.0 * t) + 0.38 * Math.sin(0.11 * x + KZ * z - 0.75 * t + 1.3));

export const T = {
  ship: [3, 1.5, ZS + 2.6], bow: [5, 6, ZS + 2.6], tail: [-1, -26, ZS], stern: [-1, -42, ZS], top: [0, 8.6, ZS], deep: [-18, -38, 0.2],
  surf: [-18, -2.5, 0.2], tug: [17, 2.5, -6], boat: [24, 1.5, -6], boom: [-10, 7.8, ZS], hstern: [-38, 0.2, ZS + 1.6], htail: [-20, 0.2, ZS + 1.6],
};
export const CAMS = {
  horiz: {pos: [10, 7, 30], look: [16, 0, -4], fov: 50},
  horiz2: {pos: [10, 5, 26], look: [-8, -1.5, -3], fov: 50},
  xray: {pos: [-60, 4, 17], look: [-30, -1.5, -3], fov: 50},
  tilt: {pos: [6, 0, 66], look: [-6, -14, -3], fov: 52},
  vert: {pos: [10, -6, 70], look: [0, -16, -3], fov: 52},
  rulerC: {pos: [16, -8, 68], look: [-2, -17, -3], fov: 52},
  bowC: {pos: [14, 9, 30], look: [-3, 5, -3], fov: 48},
  bowW: {pos: [18, 6, 46], look: [-2, 2, -3], fov: 50},
  storm: {pos: [22, 2, 72], look: [10, -8, -3], fov: 52},
  orbC: {pos: [2, -10, 72], look: [-6, -20, -3], fov: 52},
  deepC: {pos: [8, -14, 66], look: [-1, -20, -3], fov: 52},
  back: {pos: [-4, 6, 36], look: [-12, -2, -3], fov: 50},
  sideH: {pos: [10, 7, 30], look: [16, 0, -4], fov: 50},
  cover: {pos: [10, -4, 64], look: [-2, -14, -3], fov: 52},
  midStart: {pos: [-35.0, 2, 57.62], look: [0, -14, -3], fov: 52},
  midEnd: {pos: [9.98, -10, 66.28], look: [0, -14, -3], fov: 52},
  finStart: {pos: [8.16, -2, 65.94], look: [-4, -10, -3], fov: 52},
};
export const ORBITS = {
  hook: {c: [-4, -10, -3], r: [80, 70], h: [16, 8], a: [-50, -5], fov: 52},
  mid: {c: [0, -14, -3], r: [70, 70], h: [16, 4], a: [-30, 8.2], fov: 52},
  fin: {c: [-4, -10, -3], r: [70, 80], h: [8, 16], a: [10, -50], fov: 52},
};
const arrowGeo = (len, w) => { const s = new THREE.Shape(), hw = w / 2, hl = w * 1.1; s.moveTo(0, -hw * 0.45); s.lineTo(len - hl, -hw * 0.45); s.lineTo(len - hl, -hw); s.lineTo(len, 0); s.lineTo(len - hl, hw); s.lineTo(len - hl, hw * 0.45); s.lineTo(0, hw * 0.45); s.closePath(); return new THREE.ShapeGeometry(s); };

export function build(scene, sky) {
  const K = makeKit(scene, {hullW: '#f2efe6', hullR: '#c8423a', hullD: '#3b4250', deckY: '#e9c548', boomG: '#d8d2c4', lvl: '#f2c230', ballast: '#2f78b0',
    airC: '#f4f7fb', hill: '#a89a72', hill2: '#8f9a6a', boatB: '#2f5d8a', boatW: '#f4f1ea', tugR: '#b8402f', tugY: '#e8b93a', mast: '#4a4f57', rope: '#5a4a38', dotW: '#ffffff'});
  const {add, box, cyl, cloud, M} = K;
  const DS = {side: THREE.DoubleSide};
  const LX = 260;
  // ── глубина за срезом (тёмная стена) и срез воды спереди с градиентом
  const vcol = (g, f) => { const p = g.attributes.position, c = []; const a = new THREE.Color('#5aa7cc'), b = new THREE.Color('#0f2f55'); for (let i = 0; i < p.count; i++) { const k = cl(-p.getY(i) / 80); const col = a.clone().lerp(b, Math.pow(k, 0.7)); c.push(col.r * f, col.g * f, col.b * f); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); };
  { const g = new THREE.PlaneGeometry(800, 400, 4, 40); g.translate(0, -200, 0); vcol(g, 0.5);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors: true})); m.position.z = -60; scene.add(m); }
  const NXS = 520, XS0 = -260, XS1 = 260;
  const sliceG = new THREE.BufferGeometry();
  { const P = [], I = []; for (let i = 0; i <= NXS; i++) { const x = XS0 + (XS1 - XS0) * i / NXS; P.push(x, 0, 0.05, x, -300, 0.05); }
    for (let i = 0; i < NXS; i++) { const a = 2 * i; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    sliceG.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); sliceG.setIndex(I); }
  { const p = sliceG.attributes.position, c = []; const a = new THREE.Color('#62acd0'), b = new THREE.Color('#123a66'); for (let i = 0; i < p.count; i++) { const col = i % 2 ? b : a; c.push(col.r, col.g, col.b); } sliceG.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); }
  const sliceM = new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide});
  const slice = new THREE.Mesh(sliceG, sliceM); slice.renderOrder = 5; scene.add(slice);
  // полоса «качающийся слой» у поверхности (светлее), высоту задаёт волна
  // ── поверхность моря (динамическая сетка)
  const SNX = 130, SNZ = 60, SZ1 = -420;
  const surfG = new THREE.PlaneGeometry(2 * LX, -SZ1, SNX, SNZ); surfG.rotateX(-Math.PI / 2); surfG.translate(0, 0, SZ1 / 2);
  const surfM = new THREE.MeshStandardMaterial({color: '#4f97c0', transparent: true, opacity: 0.86, roughness: 0.3, metalness: 0.05, depthWrite: false, side: THREE.DoubleSide, flatShading: true});
  const surf = new THREE.Mesh(surfG, surfM); surf.renderOrder = 6; scene.add(surf);
  // ── берег вдали (Сан-Диего): холмы и светлые дома
  const hr = rnd(5);
  for (let i = 0; i < 16; i++) { const x = -260 + i * 34 + hr() * 10, h = 10 + hr() * 16; add(new THREE.ConeGeometry(26 + hr() * 14, h, 7), i % 2 ? 'hill' : 'hill2', x, h / 2 - 1.5, -440 - hr() * 20, {cast: false, recv: false}); }
  for (let i = 0; i < 22; i++) { const x = 40 + hr() * 130, h = 2 + hr() * 7; box(3 + hr() * 3, h, 3, i % 3 ? 'white' : 'towerB', x, h / 2, -418 - hr() * 8, {r: 0.05, cast: false}); }
  // ── корабль: группа ship (поворот), всё в локальных координатах вдоль x
  const ship = new THREE.Group(); scene.add(ship);
      const tailParts = [];
  // хвост: труба, к корме толще (балластные цистерны)
  const seg = (x0, x1, r0, r1, role) => { const L = x1 - x0; const g = new THREE.CylinderGeometry(r1, r0, L, 16, 1); g.rotateZ(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, 0); const m = add(g, role, 0, 0, 0, {parent: ship}); m.userData.mat0 = m.material; tailParts.push(m); return m; };
  seg(STERN, -36, 2.0, 2.0, 'hullR'); seg(-36, -30, 2.0, 1.55, 'hullR'); seg(-30, -2.5, 1.55, 1.55, 'hullW'); seg(-2.5, 0.5, 1.55, 2.1, 'hullW');
  { const g = new THREE.CylinderGeometry(2.0, 1.6, 0.6, 16, 1); g.rotateZ(-Math.PI / 2); g.translate(STERN - 0.3, 0, 0); { const m = add(g, 'hullD', 0, 0, 0, {parent: ship}); m.userData.mat0 = m.material; m.userData.keep = 1; tailParts.push(m); } }
  // кольца-полосы на хвосте (выступают на 0.15)
  for (const x of [-40, -33, -24, -14]) { const r = x < -36 ? 2.15 : 1.7; const g = new THREE.CylinderGeometry(r, r, 0.5, 16, 1); g.rotateZ(-Math.PI / 2); g.translate(x, 0, 0); { const m = add(g, 'hullD', 0, 0, 0, {parent: ship}); m.userData.mat0 = m.material; m.userData.keep = 1; tailParts.push(m); } }
  // балласт внутри хвоста (видно на рентгене)
  const balG = new THREE.CylinderGeometry(1, 1, 1, 16, 1); balG.rotateZ(-Math.PI / 2); balG.translate(0.5, 0, 0);
  const bal = add(balG, 'ballast', STERN + 0.2, 0, 0, {parent: ship, cast: false, mat: {emissive: 1, ei: 0.25}}); bal.renderOrder = 2;
  const BALL = -2 - STERN; // длина цистерн
  // носовая часть: корпус-«дом» с палубами
  box(6.6, 4.6, 5.2, 'hullW', 2.7, 0.4, 0, {parent: ship, r: 0.25});
  { const s = new THREE.Shape(); s.moveTo(0, -2.6); s.lineTo(2.5, 0); s.lineTo(0, 2.6); s.closePath(); const g = new THREE.ExtrudeGeometry(s, {depth: 4.4, bevelEnabled: false}); g.translate(0, 0, -2.2); g.rotateX(Math.PI / 2);
    add(g, 'hullW', 5.95, 0.4, 0, {parent: ship}); }
  // палубы-рёбра (становятся полами, когда стоймя) и красная полоса
  for (const x of [1.0, 3.0, 5.0]) box(0.35, 5.0, 5.6, 'deckY', x, 0.4, 0, {parent: ship, r: 0.06});
  box(6.8, 0.5, 5.4, 'hullR', 2.7, -1.75, 0, {parent: ship, r: 0.08});
  for (const x of [2.0, 4.0]) for (const y of [-0.3, 1.3]) box(0.6, 0.6, 0.12, 'glassDark', x, y, 2.66, {parent: ship, r: 0.04, cast: false, mat: {emissive: 1, win: 1, ei: 0.35}});
  cyl(0.12, 0.12, 2.6, 'mast', BOW + 1.2, 0.4, 0, {parent: ship, seg: 6, rot: [0, 0, -Math.PI / 2]});
  // стрелы: шарнир на верхней палубе у носа, сложены вдоль хвоста (к −x), раскрыты — к +y (стоймя это горизонталь влево)
  const booms = [];
  for (const [z, L] of [[-1.6, 13], [1.6, 10]]) { const g = new THREE.Group(); g.position.set(5.2, 2.75, z); ship.add(g);
    box(L, 0.42, 0.42, 'boomG', -L / 2, 0, 0, {parent: g, r: 0.05}); box(1.2, 0.7, 0.7, 'mast', -L + 0.4, 0, 0, {parent: g, r: 0.08}); booms.push(g); }
  // стрелки воздуха внутри хвоста (на рентгене)
  const airA = [];
  for (let i = 0; i < 3; i++) { const g = new THREE.Group(); g.position.set(-8 - i * 10, 0, 2.3); ship.add(g); g.rotation.z = Math.PI; add(arrowGeo(5, 1.6), 'airC', 0, 0, 0, {parent: g, cast: false, mat: DS}); g.children[0].renderOrder = 9; airA.push(g); }
  // ── рейка: вниз 91 м и вверх 17 м (стоит в мире, у корабля стоймя)
  const RX = -6.2, RZ = 0.4;
  const rulD = box(0.34, 1, 0.12, 'lvl', RX, 0, RZ, {r: 0.03, cast: false}), rulU = box(0.34, 1, 0.12, 'deckY', RX, 0, RZ, {r: 0.03, cast: false});
  const ticks = []; for (let d = 5; d < 45.5; d += 5) ticks.push(box(1.2, 0.18, 0.12, 'lvl', RX, -d, RZ + 0.02, {r: 0.02, cast: false}));
  // ── точки-«орбиты» волн на срезе: у поверхности крутятся широко, глубже — почти стоят
  const dots = []; const ringM = new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide});
  for (const d of [1.5, 5, 9, 14, 21, 30, 41]) for (let i = 0; i < 6; i++) { const x = -38 + i * 7.5 + (d % 2) * 2;
    const dot = add(new THREE.SphereGeometry(0.6, 12, 8), 'dotW', x, -d, 0.35, {cast: false, mat: {emissive: 1, ei: 0.6}}); dot.renderOrder = 8;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 24), ringM); ring.position.set(x, -d, 0.3); ring.renderOrder = 7; scene.add(ring);
    dots.push({dot, ring, x, d}); }
  // ── обычное судно (траулер) — швыряет волной
  const boat = new THREE.Group(); boat.scale.setScalar(1.4); scene.add(boat);
  { box(7, 1.6, 2.6, 'boatB', 0, 0.2, 0, {parent: boat, r: 0.3}); box(6.6, 0.3, 2.4, 'boatW', 0, 1.1, 0, {parent: boat, r: 0.08}); box(2.4, 1.8, 2, 'boatW', -0.8, 2.1, 0, {parent: boat, r: 0.12});
    box(2.0, 0.4, 0.1, 'glassDark', -0.8, 2.5, 1.02, {parent: boat, r: 0.03, cast: false}); cyl(0.09, 0.09, 4, 'mast', 0.9, 3.3, 0, {parent: boat, seg: 6}); }
  // ── буксир с тросом
  const tug = new THREE.Group(); scene.add(tug);
  { box(6, 1.8, 2.8, 'tugR', 0, 0.2, 0, {parent: tug, r: 0.3}); box(5.6, 0.3, 2.6, 'boatW', 0, 1.2, 0, {parent: tug, r: 0.08}); box(2.4, 2.0, 2.2, 'tugY', 0.6, 2.3, 0, {parent: tug, r: 0.12});
    box(2.0, 0.45, 0.1, 'glassDark', 0.6, 2.8, 1.12, {parent: tug, r: 0.03, cast: false}); cyl(0.45, 0.45, 1.6, 'hullD', -0.4, 3.6, 0, {parent: tug, seg: 10}); }
  const rope = cyl(0.09, 0.09, 1, 'rope', 0, 0, 0, {seg: 6, cast: false});
  // ── облака
  const clouds = [cloud(sky, -60, 60, -300, 6, 81), cloud(sky, 20, 70, -340, 6.4, 82), cloud(sky, 90, 58, -310, 5, 83), cloud(sky, -130, 52, -330, 5.4, 84)];

  const V = new THREE.Vector3();
  const animate = (q) => {
    const t = q.t ?? 0, A = 2.5 * (q.wave ?? 0.15), rot = sm(cl(q.rot ?? 0));
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.5 + 0.1 * i); });
    // поверхность
    { const p = surfG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const fade = cl(1 - (-z - 120) / 280); p.setY(i, WAVE(A, x, z, t) * fade); } p.needsUpdate = true; surfG.computeVertexNormals(); }
    { const p = sliceG.attributes.position; for (let i = 0; i <= NXS; i++) p.setY(2 * i, WAVE(A, p.getX(2 * i), 0, t) - 0.02); p.needsUpdate = true; }
    // корабль: лёжа качается на волне, стоймя почти неподвижен
    const sw = WAVE(A, 0, ZS, t), slope = A * (0.62 * KW * Math.cos(-1.0 * t));
    const heave = lerp(0.85 * sw, 0.08 * A * Math.sin(t * 0.5), rot);
    ship.position.set(0, lerp(-0.6, 0, rot) + heave, ZS);
    ship.rotation.set(lerp(0.05 * Math.sin(t * 0.9) * (0.4 + A), 0, rot), 0, rot * Math.PI / 2 + lerp(0.25 * slope, 0.004 * Math.sin(t * 0.6), rot));
    // рентген хвоста и балласт
    const xr = cl(q.xray ?? 0); tailParts.forEach((m) => { if (m.userData.keep) return; if (!m.userData.matX) { const c = m.userData.mat0.clone(); c.transparent = true; c.depthWrite = false; m.userData.matX = c; }
      m.material = xr > 0.004 ? m.userData.matX : m.userData.mat0; m.userData.matX.opacity = 1 - 0.6 * sm(xr); });
    const f = cl(q.fill ?? 0); bal.visible = xr > 0.004 && f > 0.01; bal.scale.set(Math.max(0.01, BALL * f), 1.25, 1.25);
    const ar = sm(q.air ?? 0); airA.forEach((g, i) => { g.visible = ar > 0.01 && xr > 0.3; g.scale.setScalar(Math.max(0.01, ar)); g.position.x = -6 - i * 11 - 2.5 * ((t * 0.8 + i * 0.3) % 1); });
    // стрелы
    const bm = sm(q.boom ?? 0); booms.forEach((g, i) => { g.rotation.z = -bm * Math.PI / 2 * (i ? 0.92 : 1); });
    // рейка
    const rr = sm(q.ruler ?? 0); rulD.visible = rulU.visible = rr > 0.01; const LD = Math.max(0.01, 45.5 * rr), LU = Math.max(0.01, 8.5 * rr);
    rulD.scale.y = LD; rulD.position.y = -LD / 2; rulU.scale.y = LU; rulU.position.y = LU / 2 + 0.05;
    ticks.forEach((m, i) => { m.visible = rr > 0.01 && (i + 1) * 5 < LD; });
    // орбиты
    const ob = sm(q.orb ?? 0), L = 1 / KW;
    dots.forEach((o, i) => { const r = Math.max(0.05, 2.4 * Math.max(A / 2.5, 0.3) * Math.exp(-o.d / L)); const ph = KW * o.x - 1.0 * t;
      o.dot.visible = o.ring.visible = ob > 0.01; o.dot.scale.setScalar(Math.max(0.01, ob)); o.ring.scale.setScalar(Math.max(0.01, r * ob));
      o.dot.position.set(o.x + r * Math.cos(ph), -o.d + r * Math.sin(ph), 0.35); o.ring.position.set(o.x, -o.d, 0.3); });
    // траулер
    const bv = sm(q.boat ?? 0); boat.visible = bv > 0.005; const bx = lerp(75, 24, bv), bz = -6;
    if (boat.visible) { const y = WAVE(A, bx, bz, t), s = A * (0.62 * KW * Math.cos(KW * bx - t) + 0.38 * 0.11 * Math.cos(0.11 * bx + KZ * bz - 0.75 * t + 1.3)); boat.position.set(bx, y + 0.1, bz); boat.rotation.set(0.12 * Math.sin(t * 1.3) * (A / 2.5), 0, Math.atan(s)); }
    // буксир
    const tv = sm(q.tug ?? 0); tug.visible = rope.visible = tv > 0.005;
    if (tug.visible) { const tx = lerp(70, 17, tv), tz = -6, y = WAVE(A, tx, tz, t); tug.position.set(tx, y + 0.1, tz); tug.rotation.set(0, 0, 0.04 * Math.sin(t));
      V.set(BOW + 2.2, 0.4, 0).applyMatrix4(ship.matrixWorld.compose(ship.position, ship.quaternion, ship.scale)); const ex = tx - 3, ey = y + 0.8, dx = ex - V.x, dy = ey - V.y, dz = tz - V.z;
      const LL = Math.hypot(dx, dy, dz); rope.scale.set(1, LL, 1); rope.position.set((V.x + ex) / 2, (V.y + ey) / 2, (V.z + tz) / 2);
      rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / LL, dy / LL, dz / LL)); }
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
