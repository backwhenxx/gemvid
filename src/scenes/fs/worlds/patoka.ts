// @ts-nocheck
// Мир «Патоковый потоп» (11.12, «ШТА?!»): Бостон, 15.01.1919. 1 ед. = 4 м. Каркас — как neftbak.ts, но без разреза:
// бак патоки (Ø 27 м → R 3.4, высота 15 м → 3.75) на причале, за ним гавань с пароходом-танкером и пожарным катером,
// перед баком улица с надземкой (эстакада + поезд), ряды кирпичных домов Норт-Энда, шпиль Old North Church,
// пожарная часть и склад на причале, на том берегу — Чарлстаун с обелиском Банкер-Хилл.
// q: t, tr (поезд по надземке, x), fill (бусины в трубе 0..1), lk (подтёки 0..1), pt (покраска в коричневый 0..1),
//    sn (снег на крышах 1..0 — оттепель), rv (полёт заклёпок, 0..1 ≈ 1,3 с), b (раскрытие стенок 0..1), w (волна 0..1),
//    el (изгиб надземки 0..1), fh (сдвиг пожарной части 0..1), th (загустение 0..1), hb (гавань коричневеет 0..1), fj (струи катера 0..1)
import * as THREE from 'three';
import {makeKit, hills, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 0.5;
const R = 3.4, H = 3.75, NS = 12, QZ = -6, WY = -0.45, RM = 23;
const gY = (x, z) => (z < QZ ? WY : 0);

export const T = {
  tank: [1.2, 3.0, 3.1], seam: [0.9, 2.2, 3.3], ship: [-7, 1.6, -9.5], pipe: [-2.6, 0.75, -4.6], el: [-1, 2.25, 6.5], train: [-14, 2.8, 6.5],
  fire: [9.6, 2.2, -0.4], church: [-17, 9.5, 14], monument: [-18, 13, -62], harbor: [6, -0.3, -16], boat: [14, 0.6, -15], wave: [6, 1.2, 6],
  roofs: [9, 3.6, 11], rivet: [2.6, 3.2, 2.8], site: [0, 0.6, 1.5], street: [-3, 0.3, 8.5],
};
export const CAMS = {
  pipeV: {pos: [-0.5, 5.8, 9.5], look: [-5, 0.8, -6], fov: 44},
  street: {pos: [6, 6.5, 20], look: [0, 2.3, -1], fov: 42},
  tank: {pos: [5, 7, 12], look: [0, 2.3, 0], fov: 42},
  seam: {pos: [4.6, 4.3, 9.0], look: [0.8, 2.0, 2.4], fov: 40},
  thaw: {pos: [9, 9, 18], look: [1, 2.2, 0], fov: 44},
  burst: {pos: [6, 8, 13], look: [0, 2.0, 0], fov: 44},
  wide2: {pos: [-7, 12, 25], look: [0, 0.6, -1], fov: 50},
  el: {pos: [-3.5, 6.2, 16.5], look: [2.5, 1.2, 2.5], fov: 46},
  low: {pos: [-9, 4.5, 3.5], look: [3, 0.8, 8], fov: 44},
  harbor: {pos: [-6, 7.5, 6], look: [8, -0.3, -14], fov: 46},
  site: {pos: [1.5, 7.5, 15], look: [0, 0.8, -1.5], fov: 44},
  cover: {pos: [7, 9, 19], look: [0, 2.4, -1], fov: 42},
};
export const ORBITS = {
  hook: {c: [0, 2, 0], r: [26, 17], h: [12, 7], a: [-70, 35], fov: 42},
  mid: {c: [0, 1, 1], r: [19, 15], h: [8, 6], a: [40, -35], fov: 44},
  fin: {c: [0, 2, 0], r: [15, 24], h: [7, 10], a: [15, -70], fov: 42},
};

export function build(scene, sky) {
  const K = makeKit(scene, {tankW: '#a9b0b4', molas: '#5a3216', cobble: '#958b7e', wharf: '#a89a84', brick2: '#a9513d', brick3: '#8e4a3a', brick4: '#b8735a',
    cornice: '#e6dac2', iron: '#3f4650', red: '#b8392e', hull: '#3a3f47', hullRed: '#9c3a2e', deckW: '#b89a6c', stack: '#d8b24a', rail: '#59626b',
    slate: '#55607a', steeple: '#f3eee4', lvl: '#f2c230', drop: '#9fd0f0'});
  const {add, box, cyl, pipe, tree, cloud, blob, smoke} = K;
  const DS = {side: THREE.DoubleSide};

  // ── земля: причал и улицы (y=0, z от QZ до +40), гавань (вода), тот берег
  { const g = new THREE.PlaneGeometry(140, 46, 1, 1); g.rotateX(-Math.PI / 2); add(g, 'wharf', 0, 0, QZ + 23, {cast: false}); }
  { const g = new THREE.PlaneGeometry(140, 3.2, 1, 1); g.rotateX(-Math.PI / 2); add(g, 'cobble', 0, 0.04, 6.5, {cast: false}); }  // Commercial St
  { const g = new THREE.PlaneGeometry(9, 30, 1, 1); g.rotateX(-Math.PI / 2); add(g, 'cobble', 0, 0.04, 23, {cast: false}); }      // переулок к Норт-Энду
  box(140, 1.2, 0.5, 'stone', 0, -0.6, QZ - 0.25, {r: 0.04, cast: false});                                                       // стенка причала
  for (let x = -60; x <= 60; x += 2.5) cyl(0.12, 0.12, 1.4, 'woodDark', x, -0.5, QZ - 0.62, {seg: 6});                             // сваи
  const wM = K.M('water', {water: 1, opacity: 0.9, smooth: true}).clone(); const wBase = wM.color.clone(), wBrown = new THREE.Color('#6b4a2a');
  { const g = new THREE.PlaneGeometry(400, 220); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, wM); m.position.set(0, WY, QZ - 0.5 - 110); m.renderOrder = 5; scene.add(m); }
  const hf = (x, z) => -0.2 + 5 * sm((-z - 52) / 30) * (0.6 + 0.4 * Math.sin(x * 0.05 + 1)) + 0.6 * vnoise(x * 0.12, 0, z * 0.12);
  hills(K, 'hillMid', -50, -120, hf, 2.2);
  hills(K, 'hillFar', -118, -200, (x, z) => 6 + 10 * sm((-z - 118) / 60) * (0.55 + 0.45 * Math.sin(x * 0.04 + 2.5)) + vnoise(x * 0.08, 3, z * 0.08), 5);
  // Чарлстаун: домики на склоне + обелиск Банкер-Хилл
  { const r = rnd(9); for (let i = 0; i < 46; i++) { const x = lerp(-60, 60, r()), z = lerp(-54, -72, r()), w = 1.4 + r() * 1.2, h = 1.6 + r() * 1.6; if (Math.abs(x + 18) < 3 && z < -58) continue;
    box(w, h, 1.6, ['brick', 'brick2', 'brick3', 'wall'][i % 4], x, hf(x, z) + h / 2 - 0.3, z, {r: 0.03, cast: false}); } }
  { const mx = -18, mz = -62, my = hf(mx, mz) - 0.2; box(3, 0.6, 3, 'stone', mx, my + 0.3, mz, {r: 0.05}); box(1.5, 16, 1.5, 'stone', mx, my + 8.5, mz, {r: 0.02});
    add(new THREE.ConeGeometry(1.08, 1.6, 4), 'stone', mx, my + 17.3, mz, {rot: [0, Math.PI / 4, 0]}); }

  // ── ряды кирпичных домов (Норт-Энд): фасады с окнами (InstancedMesh), карнизы, трубы, снег на крышах
  const winM = K.M('glass', {emissive: 1, win: 1, ei: 0.9}), frameM = K.M('cornice'); const WIN = [], FR = [];
  const snows = [];
  const row = (x0, x1, z0, z1, seed, faceZ) => { const r = rnd(seed); let x = x0;
    while (x < x1 - 0.8) { const w = Math.min(x1 - x, 1.6 + r() * 0.9), fl = 3 + Math.floor(r() * 2), h = fl * 0.8 + 0.3, cx = x + w / 2, cz = (z0 + z1) / 2, d = z1 - z0;
      box(w - 0.04, h, d, ['brick', 'brick2', 'brick3', 'brick4'][Math.floor(r() * 4)], cx, h / 2, cz, {r: 0.02});
      box(w + 0.04, 0.16, d + 0.2, 'cornice', cx, h + 0.04, cz, {r: 0.02});
      const sn = box(w - 0.2, 0.1, d - 0.2, 'snow', cx, h + 0.19, cz, {r: 0.03, cast: false}); snows.push(sn);
      box(0.35, 0.6, 0.35, 'brick3', cx + (r() - 0.5) * w * 0.6, h + 0.4, cz + (r() - 0.5) * d * 0.5, {r: 0.02});
      const nw = Math.max(2, Math.floor(w / 0.55));
      for (const fz of faceZ) for (let f = 0; f < fl; f++) for (let k = 0; k < nw; k++) {
        const wx = x + (k + 0.5) * w / nw, wy = 0.55 + f * 0.8, wz = fz > 0 ? z1 + 0.05 : z0 - 0.05;
        if (f === 0 && k === 0) { FR.push([wx, 0.42, wz, 0.34, 0.8]); continue; } // дверь — тёмная
        WIN.push([wx, wy, wz]); }
      x += w; } };
  row(-36, -6, 10, 13.5, 3, [-1, 1]); row(6, 36, 10, 13.5, 4, [-1, 1]);
  row(-36, -6, 17, 20.5, 5, [-1]); row(6, 36, 17, 20.5, 6, [-1]);
  row(-30, -14, 26, 29, 7, [-1]); row(14, 30, 26, 29, 8, [-1]);
  // Old North Church: кирпичный корпус + белый ярусный шпиль
  { const cx = -17, cz = 15.3; box(3.2, 3.4, 3.2, 'brick2', cx, 1.7, cz, {r: 0.03}); box(1.6, 5.2, 1.6, 'brick2', cx, 2.6, cz - 0.4, {r: 0.02});
    box(1.3, 1.2, 1.3, 'steeple', cx, 5.8, cz - 0.4, {r: 0.02}); box(1.0, 1.0, 1.0, 'steeple', cx, 6.9, cz - 0.4, {r: 0.02}); box(0.75, 0.8, 0.75, 'steeple', cx, 7.8, cz - 0.4, {r: 0.02});
    add(new THREE.ConeGeometry(0.42, 2.6, 8), 'steeple', cx, 9.5, cz - 0.4); cyl(0.03, 0.03, 0.6, 'metal', cx, 11.1, cz - 0.4, {seg: 6}); }
  // переулок: голые деревья и фонари
  for (const [x, z, s] of [[-3.2, 16, 41], [3.2, 22, 42], [-3.2, 25, 43]]) tree(x, 0, z, 2.2, 0.9, s, {bare: true});
  const lampM = K.M('lamp', {emissive: 1, win: 1, ei: 0.8});
  for (let x = -30; x <= 30; x += 7.5) { cyl(0.05, 0.07, 1.5, 'iron', x + 1.5, 0.75, 8.7, {seg: 6}); add(new THREE.SphereGeometry(0.14, 10, 8), 'lamp', x + 1.5, 1.6, 8.7, {material: lampM, cast: false}); }

  // ── надземка (Atlantic Avenue El) вдоль улицы: опоры, балки, настил, рельсы; центр x∈[−6,6] — отдельная группа (её гнёт волна)
  const elSec = new THREE.Group(); elSec.position.set(0, 0, 7.4); scene.add(elSec);
  const elPart = (x0, x1, parent, dz) => {
    for (let x = x0; x <= x1 + 1e-6; x += 3) for (const z of [5.4, 7.6]) box(0.16, 2.0, 0.16, 'iron', x, 1.0, z - dz, {parent, r: 0.01});
    for (let x = x0; x <= x1 + 1e-6; x += 3) box(0.14, 0.14, 2.5, 'iron', x, 1.95, 6.5 - dz, {parent, r: 0.01});
    const L = x1 - x0 + 3; box(L, 0.22, 0.14, 'iron', (x0 + x1) / 2, 2.1, 5.4 - dz, {parent, r: 0.01}); box(L, 0.22, 0.14, 'iron', (x0 + x1) / 2, 2.1, 7.6 - dz, {parent, r: 0.01});
    box(L, 0.1, 2.3, 'woodDark', (x0 + x1) / 2, 2.25, 6.5 - dz, {parent, r: 0.01});
    for (const z of [6.0, 7.0]) box(L, 0.06, 0.08, 'rail', (x0 + x1) / 2, 2.33, z - dz, {parent, r: 0.01}); };
  elPart(-55, -7.5, scene, 0); elPart(7.5, 55, scene, 0); elPart(-4.5, 4.5, elSec, 7.4);
  // поезд: два вагона
  const train = new THREE.Group(); scene.add(train);
  for (const dx of [0, -3.7]) { box(3.5, 0.95, 0.85, 'hullRed', dx, 2.85, 6.5, {parent: train, r: 0.06}); box(3.6, 0.1, 0.95, 'slate', dx, 3.36, 6.5, {parent: train, r: 0.03});
    for (let k = 0; k < 6; k++) for (const s of [-1, 1]) box(0.32, 0.3, 0.04, 'glass', dx - 1.4 + k * 0.56, 2.98, 6.5 + s * 0.44, {parent: train, cast: false, r: 0.01, mat: {emissive: 1, win: 1, ei: 0.7}}); }

  // ── бак: 12 листов-лепестков (каждый на шарнире у основания), заклёпочные пояса, лестница, крыша-конус
  const tankM = K.M('tankW').clone(); tankM.side = THREE.DoubleSide; const cGrey = new THREE.Color('#a9b0b4'), cBrown = new THREE.Color('#6f4a30');
  cyl(R + 0.3, R + 0.35, 0.3, 'concrete', 0, 0.15, 0, {seg: 36});
  const D = 2 * Math.PI / NS, piv = [], streaks = [];
  for (let i = 0; i < NS; i++) {
    const a = i * D + 0.2, gr = new THREE.Group(); gr.rotation.y = a; scene.add(gr);
    const pv = new THREE.Group(); pv.position.set(R, 0.3, 0); gr.add(pv); piv.push(pv);
    const g = new THREE.CylinderGeometry(R, R, H - 0.3, 6, 1, true, Math.PI / 2 - D / 2, D); g.translate(-R, (H - 0.3) / 2, 0);
    add(g, 'tankW', 0, 0, 0, {parent: pv, material: tankM, mat: DS});
    for (let k = 1; k < 6; k++) { const tg = new THREE.TorusGeometry(R + 0.02, 0.025, 4, 6, D); tg.rotateX(-Math.PI / 2); tg.rotateY(-D / 2); tg.translate(-R, k * (H - 0.3) / 6, 0); add(tg, 'rail', 0, 0, 0, {parent: pv, cast: false}); }
    // подтёки по шву
    const r = rnd(70 + i); for (let k = 0; k < 2; k++) { const sx = new THREE.Group(); const yy = (1 + Math.floor(r() * 4)) * (H - 0.3) / 6, ang = (r() - 0.5) * D * 0.8;
      sx.position.set(-R + (R + 0.035) * Math.cos(ang), yy, -(R + 0.035) * Math.sin(ang)); sx.rotation.y = ang; pv.add(sx);
      box(0.012, 1, 0.13, 'molas', 0, -0.5, 0, {parent: sx, cast: false, r: 0.004}); sx.userData.L = Math.min(0.6 + r() * 1.2, yy + 0.25); streaks.push(sx); }
  }
  // лестница по стенке (неподвижная часть — у основания)
  const roof = new THREE.Group(); roof.position.set(0, H, 0); scene.add(roof);
  add(new THREE.ConeGeometry(R + 0.12, 0.7, 36, 1, true), 'tankW', 0, 0.35, 0, {parent: roof, material: tankM, mat: DS});
  cyl(0.3, 0.3, 0.2, 'rail', 0, 0.78, 0, {parent: roof, seg: 10});
  const roofSnow = add(new THREE.ConeGeometry(R - 0.3, 0.5, 36, 1, true), 'snow', 0, 0.5, 0, {parent: roof, cast: false, mat: DS}); snows.push(roofSnow);
  // заклёпки (летят при разрыве)
  const rivG = new THREE.IcosahedronGeometry(0.07, 0), rivets = []; { const r = rnd(90); for (let i = 0; i < 44; i++) { const a = r() * Math.PI * 2, y = 0.6 + r() * (H - 1);
    const m = add(rivG, 'iron', 0, 0, 0, {cast: false}); m.userData = {a, y, v: 5 + r() * 6, vy: 1 + r() * 3}; rivets.push(m); } }

  // ── пароход-танкер у причала и труба к баку с бусинами патоки
  const ship = new THREE.Group(); ship.position.set(-7, WY, -9.6); scene.add(ship);
  { const sh = new THREE.Shape(); sh.moveTo(-9, 0.3); sh.lineTo(8, 0.3); sh.lineTo(9.5, 1.6); sh.lineTo(-9.3, 1.6); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {depth: 2.4, bevelEnabled: false}); g.translate(0, -0.6, -1.2); add(g, 'hull', 0, 0, 0, {parent: ship});
    box(17.2, 0.25, 2.5, 'hullRed', -0.45, 0.12, 0, {parent: ship, r: 0.02}); box(18.6, 0.1, 2.3, 'deckW', 0.1, 1.05, 0, {parent: ship, r: 0.02});
    box(2.4, 1.1, 1.8, 'wall', -5.5, 1.6, 0, {parent: ship, r: 0.04}); box(2.8, 0.12, 2.1, 'slate', -5.5, 2.2, 0, {parent: ship, r: 0.02});
    cyl(0.36, 0.4, 2.2, 'stack', -3.6, 2.2, 0, {parent: ship, seg: 12}); box(0.8, 0.15, 0.8, 'iron', -3.6, 3.3, 0, {parent: ship, r: 0.02});
    for (const x of [-7.5, 2.5]) cyl(0.08, 0.1, 4.5, 'woodDark', x, 3.2, 0, {parent: ship, seg: 6});
    for (const x of [-1, 2, 5]) cyl(0.35, 0.35, 0.3, 'iron', x, 1.2, 0, {parent: ship, seg: 10}); }
  const shipSmoke = smoke(-10.6, WY + 3.4, -9.6, 7, 1.1);
  const pIn = pipe([[-6.5, 1.0, -8.2], [-6.5, 1.0, -5.4], [-3.6, 0.8, -5.4], [-2.3, 0.8, -2.5]], 0.13, 'iron', {});
  for (const [x, z] of [[-6.5, -6.2], [-4.8, -5.4]]) box(0.12, 0.9, 0.12, 'woodDark', x, 0.45, z, {r: 0.01});
  const dGeo = new THREE.IcosahedronGeometry(0.11, 0), beads = []; for (let i = 0; i < 26; i++) beads.push(add(dGeo, 'molas', 0, 0, 0, {cast: false}));
  const inCurve = pIn.userData.curve;

  // ── пожарная часть (кирпич, две красные арки, рукавная башня) и склад
  const fire = new THREE.Group(); fire.position.set(9.6, 0, -2.4); scene.add(fire);
  box(3.6, 2.6, 3.2, 'brick2', 0, 1.3, 0, {parent: fire, r: 0.03}); box(3.8, 0.16, 3.4, 'cornice', 0, 2.66, 0, {parent: fire, r: 0.02});
  box(1.1, 3.6, 1.1, 'brick2', 1.5, 1.8, -1.2, {parent: fire, r: 0.02}); add(new THREE.ConeGeometry(0.85, 0.8, 4), 'slate', 1.5, 4.0, -1.2, {parent: fire, rot: [0, Math.PI / 4, 0]});
  for (const x of [-0.8, 0.8]) { box(1.1, 1.5, 0.08, 'red', x, 0.78, 1.62, {parent: fire, r: 0.02}); box(1.3, 0.16, 0.1, 'cornice', x, 1.6, 1.64, {parent: fire, r: 0.02}); }
  for (const x of [-1, 0, 1]) box(0.4, 0.5, 0.06, 'glass', x, 2.05, 1.62, {parent: fire, cast: false, r: 0.01, mat: {emissive: 1, win: 1, ei: 0.8}});
  const shed = new THREE.Group(); shed.position.set(-11.5, 0, -2.6); scene.add(shed);
  box(6, 1.8, 3.4, 'wood', 0, 0.9, 0, {parent: shed, r: 0.03});
  { const sh = new THREE.Shape(); sh.moveTo(-1.8, 0); sh.lineTo(1.8, 0); sh.lineTo(0, 0.9); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, {depth: 6.2, bevelEnabled: false}); g.rotateY(Math.PI / 2); g.translate(-3.1, 1.8, 0); add(g, 'slate', 0, 0, 0, {parent: shed}); }
  for (const x of [-1.8, 0, 1.8]) box(1.0, 1.3, 0.06, 'woodDark', x, 0.66, 1.72, {parent: shed, r: 0.01});
  // бочки и ящики на причале (их уносит волна)
  const cargo = []; { const r = rnd(55); for (let i = 0; i < 14; i++) { const x = lerp(-9, -4, r()) + (i > 9 ? 12 : 0), z = lerp(-1, 2.8, r());
    const m = i % 3 === 2 ? box(0.42, 0.42, 0.42, 'wood', x, 0.21, z, {r: 0.03}) : cyl(0.2, 0.2, 0.5, 'barrel', x, 0.25, z, {seg: 10});
    m.userData = {x, z, y: m.position.y, ry: r() * 3}; cargo.push(m); } }

  // ── пожарный катер в гавани: две дуги-струи (бусины)
  const boat = new THREE.Group(); boat.position.set(14, WY, -15); boat.rotation.y = 0.6; scene.add(boat);
  box(4.2, 0.7, 1.4, 'red', 0, 0.15, 0, {parent: boat, r: 0.1}); box(1.6, 0.8, 1.0, 'wall', -0.6, 0.9, 0, {parent: boat, r: 0.04}); cyl(0.18, 0.2, 1.0, 'iron', 0.6, 1.0, 0, {parent: boat, seg: 8});
  cyl(0.06, 0.06, 0.6, 'metal', 1.5, 0.8, 0, {parent: boat, seg: 6});
  const jetG = new THREE.IcosahedronGeometry(0.1, 0), jets = []; for (let i = 0; i < 36; i++) jets.push(add(jetG, 'drop', 0, 0, 0, {cast: false}));
  const boatSmoke = smoke(14.4, WY + 1.6, -14.6, 5, 0.6);

  // ── поток патоки: полярная сетка вокруг бака, высота = земля + толщина (вне потока — под землёй)
  const NR = 72, NA = 128, P = new Float32Array((NR + 1) * (NA + 1) * 3), I = [];
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + 1, c = a + NA + 1, d = c + 1; I.push(a, c, b, b, c, d); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(P, 3)); fg.setIndex(I);
  const molM = new THREE.MeshStandardMaterial({color: '#5a3216', roughness: 0.28, metalness: 0.05}); const cWet = new THREE.Color('#5a3216'), cThick = new THREE.Color('#3f230f');
  const flood = new THREE.Mesh(fg, molM); flood.receiveShadow = true; flood.renderOrder = 6; scene.add(flood);
  const rAt = (j) => R * 0.0 + RM * Math.pow(j / NR, 1.15);
  const thick = (r, ang, w, t, th) => {
    if (w <= 0) return 0;
    const rf = R + (RM - R) * Math.pow(w, 0.75) + 0.6 * (vnoise(Math.cos(ang) * 3, Math.sin(ang) * 3, 1) - 0.5) * sm(w * 3);
    if (r > rf + 0.35) return 0;
    const core = (H - 0.2) * (1 - sm(w / 0.3)) * (r < R ? 1 : sm(1 - (r - R) / 1.5));
    const A = 1.9 * (1 - 0.75 * sm(w)) * sm(w / 0.12);
    const res = 0.22 + 0.25 * (1 - Math.min(1, r / Math.max(rf, 1e-3))) * (1 - 0.6 * w);
    const crest = A * Math.exp(-Math.pow((r - rf + 0.9) / 1.0, 2));
    const edge = sm((rf + 0.35 - r) / 0.5);
    const rip = 0.04 * Math.sin(r * 2.3 - t * 3 + ang * 5) * (1 - th);
    return Math.max(core, (res + crest + rip) * edge);
  };

  const clouds = [cloud(sky, -20, 30, -60, 2.6, 51), cloud(sky, 12, 34, -70, 3, 52), cloud(sky, 34, 30, -64, 2.2, 53), cloud(sky, -40, 28, -58, 2.4, 54)];
  // окна и двери — InstancedMesh
  { const g = new THREE.BoxGeometry(0.3, 0.44, 0.06), im = new THREE.InstancedMesh(g, winM, WIN.length), m4 = new THREE.Matrix4();
    WIN.forEach((p, i) => { m4.makeTranslation(p[0], p[1], p[2]); im.setMatrixAt(i, m4); }); im.frustumCulled = false; scene.add(im);
    const g2 = new THREE.BoxGeometry(0.34, 0.8, 0.06), im2 = new THREE.InstancedMesh(g2, K.M('door'), FR.length);
    FR.forEach((p, i) => { m4.makeTranslation(p[0], p[1], p[2]); im2.setMatrixAt(i, m4); }); im2.frustumCulled = false; scene.add(im2); }

  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.25 + 0.06 * i); });
    shipSmoke(t, 1); boatSmoke(t, q.fj ?? 0);
    train.position.x = q.tr ?? -40;
    // бусины в трубе
    const fl = q.fill ?? 0; beads.forEach((m, i) => { const u = ((t * 0.08 + i / 26) % 1 + 1) % 1, p = inCurve.getPointAt(u); m.position.set(p.x, p.y + 0.02, p.z + 0.16); m.visible = fl > 0.02 && i / 26 < fl * 1.1; });
    // покраска, подтёки, снег
    tankM.color.copy(cGrey).lerp(cBrown, sm(q.pt ?? 0));
    const lk = q.lk ?? 0; streaks.forEach((s, i) => { const v = Math.max(0.001, sm(lk * 1.4 - (i % 5) * 0.08) * s.userData.L); s.scale.y = v; s.visible = v > 0.01; });
    const sn = q.sn ?? 1; snows.forEach((m) => { if (m === roofSnow) m.scale.setScalar(Math.max(0.001, sn)); else m.scale.set(1, Math.max(0.001, sn), 1); m.visible = sn > 0.02; });
    // разрыв: лепестки падают наружу и отъезжают, крыша оседает
    const b = q.b ?? 0;
    piv.forEach((pv, i) => { const k = sm(b * (1.1 + 0.25 * hash3(i, 1, 2)) - 0.08 * hash3(i, 2, 3)), f = 0.55 + 0.9 * hash3(i, 5, 1);
      pv.rotation.z = -k * f * 1.45; pv.position.x = R + k * (0.4 + 1.4 * hash3(i, 3, 3)); pv.rotation.x = k * 0.25 * (hash3(i, 7, 7) - 0.5); });
    const rb = sm(b); roof.position.y = lerp(H, 0.55, rb); roof.rotation.set(0.35 * rb, 0, -0.25 * rb); roof.position.x = 0.8 * rb;
    // заклёпки
    const rv = q.rv ?? 0, tau = rv * 1.3;
    rivets.forEach((m) => { const u = m.userData, rr = R + u.v * tau, y = u.y + u.vy * tau - 4.9 * tau * tau;
      m.position.set(Math.cos(u.a) * rr, y, -Math.sin(u.a) * rr); m.visible = rv > 0.005 && rv < 0.995 && y > 0.05; });
    // поток
    const w = q.w ?? 0, th = q.th ?? 0, cl = sm(q.cl ?? 0);
    flood.visible = w > 0.003 && cl < 0.995; const rc = (RM + 1) * (1 - cl);
    if (flood.visible) {
      for (let j = 0; j <= NR; j++) { const r = rAt(j); for (let i = 0; i <= NA; i++) { const a = (i / NA) * Math.PI * 2, x = Math.cos(a) * r, z = -Math.sin(a) * r, k = (j * (NA + 1) + i) * 3;
        const d = thick(r, a, w, t, th) * (cl > 0 ? sm((rc - r + 0.6 * (vnoise(Math.cos(a) * 2, Math.sin(a) * 2, 5) - 0.5)) / 0.6) : 1), gy = gY(x, z); P[k] = x; P[k + 1] = d > 0.03 ? gy + d : gy - 0.3; P[k + 2] = z; } }
      fg.attributes.position.needsUpdate = true; fg.computeVertexNormals(); fg.computeBoundingSphere();
    }
    molM.color.copy(cWet).lerp(cThick, th); molM.roughness = lerp(0.28, 0.85, th);
    // волна уносит груз
    const rf = R + (RM - R) * Math.pow(Math.max(0, w), 0.75);
    cargo.forEach((m, i) => { const u = m.userData, r0 = Math.hypot(u.x, u.z), push = Math.max(0, rf - r0) * 0.55, k = r0 > 1e-3 ? push / r0 : 0;
      const x = u.x * (1 + k), z = u.z * (1 + k), a = Math.atan2(-z, x), d = thick(Math.hypot(x, z), a, w, t, th);
      m.position.set(x, push > 0 ? gY(x, z) + Math.max(u.y, d + 0.05) : u.y, z); m.rotation.set(push > 0 ? 0.6 * Math.sin(i + push) : 0, u.ry + push * 0.8, push > 0 ? 0.4 : 0); });
    // надземка и пожарная часть
    const el = sm(q.el ?? 0); elSec.rotation.x = 0.28 * el; elSec.position.y = -0.35 * el;
    const fh = sm(q.fh ?? 0); fire.position.x = 9.6 + 0.7 * fh; fire.rotation.y = -0.08 * fh; fire.rotation.z = -0.04 * fh;
    // гавань коричневеет; струи катера
    wM.color.copy(wBase).lerp(wBrown, sm(q.hb ?? 0));
    const fj = q.fj ?? 0, bp = new THREE.Vector3();
    jets.forEach((m, i) => { const s = i < 18 ? 0 : 1, u = (((t * 0.7 + (i % 18) / 18) % 1) + 1) % 1; bp.set(1.5, 1.1, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.6).add(boat.position);
      const tx = -2 + s * 5, tz = QZ + 1.5, x = lerp(bp.x, tx, u), z = lerp(bp.z, tz, u), y = bp.y + 4.5 * u * (1 - u) + lerp(0, 0.3, u);
      m.position.set(x, y, z); m.visible = fj > 0.05 && i % 18 < fj * 19; });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
