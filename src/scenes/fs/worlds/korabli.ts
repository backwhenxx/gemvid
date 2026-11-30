// @ts-nocheck
// Мир «Топ-5 самых длинных кораблей» (30.11): гавань у Манхэттена (1 ед. = 10 м), корабли стоят параллельно, носом к +z,
// кормы на одной линии ZS. Справа — набережная с небоскрёбами и Эмпайр-стейт-билдинг (443 м с антенной).
// p5 «Пайониринг Спирит» 382 (катамаран, снимает платформу), p4 «MSC Ирина» 400 (контейнеры), p3 «Батиллюс» 414 (рядом «Титаник» 269),
// p2 «Сиуайз Джайент» 458 (тонет и поднимается), p1 «Прелюд» 488 (буксиры, факел; в хуке встаёт на корму рядом с Эмпайр-стейт).
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeKit, rnd, sm, lerp, vnoise} from '../kit';

const ZS = -30, BED = -6, QX = 12, QY = 0.8;
export const SHIPS = [
  {key: 'p5', x: -64, L: 38.2, B: 12.4, D: 1.5, F: 2.2, hull: 'psHull', deck: 'psDeck', kind: 'ps'},
  {key: 'p4', x: -44, L: 40.0, B: 6.1, D: 1.6, F: 1.1, hull: 'boxHull', deck: 'dark', kind: 'box'},
  {key: 'p3', x: -27, L: 41.4, B: 6.3, D: 2.8, F: 0.8, hull: 'tankHull', deck: 'tankDeck', kind: 'tank'},
  {key: 'p2', x: -12, L: 45.8, B: 6.9, D: 2.5, F: 0.9, hull: 'sgHull', deck: 'sgDeck', kind: 'tank'},
  {key: 'p1', x: 3, L: 48.8, B: 7.4, D: 1.5, F: 2.0, hull: 'flHull', deck: 'flDeck', kind: 'flng'},
];
const SH = Object.fromEntries(SHIPS.map((s) => [s.key, s]));
const ESB = [22, 16];
const tapeX = (s) => s.x + s.B / 2 + 1.1;
export const T = Object.assign(
  Object.fromEntries(SHIPS.map((s) => [s.key, [tapeX(s), 0.4, ZS + s.L * 0.62]])),
  Object.fromEntries(SHIPS.map((s) => [s.key + 'b', [s.x, s.F + 1.5, ZS + s.L * 0.3]])),
  {esb: [ESB[0] - 2.2, 30, ESB[1]], esbTop: [ESB[0], 42, ESB[1]], standTop: [3, 46, ZS + 48.8 + 1.2], plat: [-64, 4.2, ZS + 38.2 - 6.5], legs: [-64 + 1.8, 1.2, ZS + 38.2 - 4],
    boxes: [-44 + 1.5, 3.4, ZS + 26], titanic: [-35.5, 2.6, ZS + 14], smoke: [-12, 3.5, ZS + 26], tugs: [3, 1.2, ZS + 48.8 + 9], flare: [3, 8.5, ZS + 48.8 - 1.5], quay: [QX + 2, QY + 0.5, -5]});
const cam = (s) => ({pos: [s.x + 17, 24, ZS + s.L + 17], look: [s.x - 1, 0.5, ZS + s.L * 0.44], fov: 40});
export const CAMS = {
  hook: {pos: [-14, 15, 86], look: [9, 25, 17], fov: 40},
  hook2: {pos: [-18, 17, 94], look: [8, 24, 15], fov: 40},
  p5: cam(SH.p5), p4: cam(SH.p4), p3: cam(SH.p3), p2: cam(SH.p2), p1: {pos: [10, 34, ZS + 48.8 + 39], look: [0, 0, ZS + 48.8 * 0.75], fov: 40},
  p1b: {pos: [26, 18, ZS + 48.8 + 26], look: [2, 2, ZS + 34], fov: 40},
  wide: {pos: [14, 50, 66], look: [-32, 0, -12], fov: 40},
  cover: {pos: [14, 40, 58], look: [-26, 0, -10], fov: 40},
};

export function build(scene, sky) {
  const K = makeKit(scene, {seabed: '#6f8f96', quayC: '#b8b2a6', quayD: '#8f897e', esbC: '#d8cdb8', bA: '#c9c2b6', bB: '#9fa6b2', bC: '#d7b48e', bD: '#b9c4cc', bE: '#c98f6e',
    psHull: '#34507a', psDeck: '#8d949c', boxHull: '#2b3448', tankHull: '#3d4250', tankDeck: '#7c8f66', sgHull: '#5b3a36', sgDeck: '#b2563f', flHull: '#d4d7da', flDeck: '#8f979e',
    bottom: '#b8473c', yellowL: '#f2c23a', tug: '#d8483a', titanB: '#26282e', funnel: '#d9a441', flame: '#ffb24a', boxA: '#e0773c', boxB: '#3f8fc4', boxC: '#6aa35a', boxD: '#d84a3a', boxE: '#e8d9b0', hillMid: '#93b79a', hillFar: '#b9c9d8', woodP: '#c49a6c', woodD: '#6e4a33'});
  const {add, box, cyl, blob, cloud, M, smoke} = K;

  // ── море: дно, гладь
  { const g = new THREE.PlaneGeometry(700, 700, 70, 70); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, BED + 0.6 * vnoise(p.getX(i) * 0.05, 1, p.getZ(i) * 0.05)); g.computeVertexNormals(); add(g, 'seabed', 0, 0, 0, {cast: false}); }
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), M('water', {water: 1, opacity: 0.88, smooth: true})); m.geometry.rotateX(-Math.PI / 2); m.renderOrder = 5; scene.add(m); }
  // холмы на горизонте со всех сторон (кольцо)
  { const P = [], I = [], NA = 96, NR = 8;
    for (let j = 0; j <= NR; j++) for (let i = 0; i <= NA; i++) { const a = (i / NA) * Math.PI * 2, r = lerp(230, 300, j / NR), x = Math.cos(a) * r, z = Math.sin(a) * r;
      P.push(x, -0.5 + (6 + 10 * (0.5 + 0.5 * Math.sin(a * 5 + 1.3))) * Math.sin((j / NR) * Math.PI * 0.9) + 2 * vnoise(x * 0.05, 2, z * 0.05), z); }
    for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + 1, c = a + NA + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const ng = g.toNonIndexed(); ng.computeVertexNormals();
    const m = add(ng, 'hillFar', 0, 0, 0, {cast: false, recv: false}); m.material = m.material.clone(); m.material.side = THREE.DoubleSide; }

  // ── Манхэттен: набережная справа (x > QX), небоскрёбы с полосами окон, Эмпайр-стейт
  box(80, QY - BED, 220, 'quayC', QX + 40, (QY + BED) / 2, -20, {r: 0.05, cast: false});
  box(0.5, 0.5, 220, 'quayD', QX + 0.3, QY + 0.25 + 0.03, -20, {cast: false});
  const winG = [];
  const bands = (w, d, x, z, y0, y1, step) => { for (let y = y0 + 0.9; y < y1 - 0.4; y += step) { const g1 = new THREE.BoxGeometry(w + 0.32, 0.45, d + 0.32); g1.translate(x, y, z); winG.push(g1); } };
  const tower = (x, z, w, d, h, role) => { box(w, h, d, role, x, QY + h / 2 + 0.03, z, {r: 0.05}); bands(w, d, x, z, QY, QY + h, 1.25); box(w + 0.2, 0.3, d + 0.2, 'quayD', x, QY + h + 0.18, z, {cast: false}); };
  { const r = rnd(41), roles = ['bA', 'bB', 'bC', 'bD', 'bE'];
    const spots = [[17, -6], [30, -14], [17, -48], [27, -50], [36, -38], [38, 4], [46, -22], [44, -54], [18, -30], [29, -28], [50, 14], [33, -66], [19, -68], [48, -8], [40, 30], [36, 44]];
    spots.forEach(([x, z], i) => { const w = 4 + r() * 3, d = 4 + r() * 3, h = 8 + r() * (x > 35 ? 20 : 14); tower(x, z, w, d, h, roles[i % 5]); }); }
  { const [x, z] = ESB; const y = QY + 0.03;
    const tier = (w, y0, y1) => { box(w, y1 - y0, w, 'esbC', x, y0 + (y1 - y0) / 2, z, {r: 0.04}); for (let k = -2; k <= 2; k++) for (const s of [-1, 1]) {
      const g1 = new THREE.BoxGeometry(0.3, y1 - y0 - 0.8, 0.3); g1.translate(x + k * w / 5.5, y0 + (y1 - y0) / 2, z + s * (w / 2 + 0.06)); winG.push(g1);
      const g2 = new THREE.BoxGeometry(0.3, y1 - y0 - 0.8, 0.3); g2.translate(x + s * (w / 2 + 0.06), y0 + (y1 - y0) / 2, z + k * w / 5.5); winG.push(g2); } };
    tier(7.5, y, y + 6); tier(5.4, y + 6, y + 31); tier(4.2, y + 31, y + 35.5); tier(2.8, y + 35.5, y + 37.6);
    cyl(0.9, 1.3, 2.2, 'esbC', x, y + 38.7, z, {seg: 8}); cyl(0.08, 0.25, 4.4, 'quayD', x, y + 42.0, z, {seg: 6}); }
  { const g = mergeGeometries(winG); add(g, 'glassDark', 0, 0, 0, {cast: false}); }
  // деревья и фонари на набережной
  for (let z = -100; z < 70; z += 7) { if (Math.abs(z - ESB[1]) < 6) continue; K.tree(QX + 2.2, QY + 0.02, z, 0.9, 0.55, 700 + z); }
  for (let z = -96; z < 70; z += 14) { cyl(0.05, 0.06, 1.4, 'dark', QX + 1.0, QY + 0.7, z, {seg: 5}); add(new THREE.SphereGeometry(0.14, 8, 6), 'lamp', QX + 1.0, QY + 1.45, z, {mat: {emissive: 1, ei: 1.2}, cast: false}); }

  // ── корпус: план (x, z) выдавлен по y; низ красный (под водой), верх — борт и палуба
  const planShape = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z))); s.closePath(); return s; };
  const plan = (L, B, bowL, notch) => {
    const h = B / 2, pts = [[-h + 0.3, 0], [h - 0.3, 0], [h, 0.4]];
    const bz = L - bowL; pts.push([h, bz]);
    const side = []; for (let i = 1; i <= 8; i++) { const t = i / 8; side.push([h * Math.cos(t * Math.PI / 2) ** 0.8, bz + bowL * Math.sin(t * Math.PI / 2)]); }
    if (notch) { // катамаран: щель от носа
      const n = notch.w / 2; pts.push([h, L - 1.2], [h - 0.6, L], [n + 0.3, L], [n, L - 0.4], [n, L - notch.l], [-n, L - notch.l], [-n, L - 0.4], [-n - 0.3, L], [-h + 0.6, L], [-h, L - 1.2]);
    } else { side.forEach((p) => pts.push(p)); for (let i = side.length - 2; i >= 0; i--) pts.push([-side[i][0], side[i][1]]); pts.push([-h, bz]); }
    pts.push([-h, 0.4]); return planShape(pts);
  };
  const hull = (s, parent, bowL = 4, notch = null) => {
    const sh = plan(s.L, s.B, bowL, notch);
    const lo = new THREE.ExtrudeGeometry(sh, {depth: s.D - 0.3, bevelEnabled: false}); lo.rotateX(-Math.PI / 2); lo.translate(0, -s.D, 0);
    add(lo, 'bottom', 0, 0, 0, {parent});
    const up = new THREE.ExtrudeGeometry(sh, {depth: s.F + 0.3, bevelEnabled: false}); up.rotateX(-Math.PI / 2); up.translate(0, -0.3, 0);
    add(up, s.hull, 0, 0, 0, {parent, material: [M(s.deck), M(s.hull)]});
  };
  const house = (parent, x, y, z, w, h, d, role = 'white') => { box(w, h, d, role, x, y + h / 2 + 0.03, z, {parent, r: 0.05});
    for (let yy = y + 0.6; yy < y + h - 0.3; yy += 0.8) box(w + 0.3, 0.22, d + 0.3, 'glassDark', x, yy, z, {parent, cast: false, r: 0.02}); };
  const funnel = (parent, x, y, z, r, h, role = 'red') => { cyl(r * 0.9, r, h, role, x, y + h / 2 + 0.03, z, {parent, seg: 10}); cyl(r * 0.92, r * 0.92, 0.35, 'dark', x, y + h + 0.2, z, {parent, seg: 10}); };

  const ships = {};
  for (const s of SHIPS) {
    const g = new THREE.Group(); g.position.set(s.x, 0, ZS); scene.add(g);
    const inner = new THREE.Group(); g.add(inner);
    const o = {g, inner, s};
    if (s.kind === 'ps') {
      hull(s, inner, 3, {w: 5.9, l: 12.2});
      house(inner, 0, s.F, 4.0, 10.5, 3.2, 5.0); house(inner, 0, s.F + 3.2, 3.2, 6, 1.6, 2.6);
      cyl(0.5, 0.5, 2.2, 'dark', -3.8, s.F + 4.3, 2.2, {parent: inner, seg: 8}); cyl(0.5, 0.5, 2.2, 'dark', 3.8, s.F + 4.3, 2.2, {parent: inner, seg: 8});
      for (const side of [-1, 1]) for (let k = 0; k < 6; k++) box(1.6, 0.17, 0.9, 'yellowL', side * 3.6, s.F + 0.115, s.L - 11 + k * 1.9, {parent: inner, cast: false});
      box(4, 1.6, 2, 'white', -3.6, s.F + 0.83, 12, {parent: inner}); cyl(0.15, 0.15, 7, 'yellowL', 3.5, s.F + 3.5, 13, {parent: inner, seg: 6, rot: [0.5, 0, 0]});
    } else if (s.kind === 'box') {
      hull(s, inner, 5);
      house(inner, 0, s.F, s.L * 0.68, 5.6, 3.6, 1.4); funnel(inner, 0, s.F, 5.0, 0.7, 2.4, 'dark');
      house(inner, 0, s.F, 2.5, 4.8, 1.6, 2.4);
      const cols = ['boxA', 'boxB', 'boxC', 'boxD', 'boxE', 'boxB'], r = rnd(77); o.bays = [];
      for (let z = 7.0; z < s.L - 5.5; z += 1.3) { if (Math.abs(z - s.L * 0.68) < 1.3) continue;
        const bg = new THREE.Group(); bg.position.set(0, s.F + 0.03, z); inner.add(bg); const w = s.B * (z > s.L - 9 ? 0.72 : 0.92), h = 1.2 + r() * 0.9;
        for (let k = 0; k < 4; k++) box(w / 4 - 0.06, h, 1.18, cols[Math.floor(r() * cols.length)], -w / 2 + w / 8 + k * w / 4, h / 2, 0, {parent: bg, r: 0.02});
        o.bays.push(bg); }
    } else if (s.kind === 'tank') {
      hull(s, inner, s.L * 0.1);
      house(inner, 0, s.F, 3.4, 5.2, 4.2, 3.6); house(inner, 0, s.F + 4.2, 3.4, 5.8, 0.8, 1.6);
      funnel(inner, 0, s.F, 1.3, 0.75, 4.8, s.key === 'p2' ? 'white' : 'red');
      cyl(0.18, 0.18, s.L - 12, 'metal', 0, s.F + 0.4, (s.L + 5) / 2 + 1, {parent: inner, seg: 6, rot: [Math.PI / 2, 0, 0]});
      for (let z = 9; z < s.L - 4; z += 3.2) { box(0.25, 0.5, 0.25, 'metal', 0, s.F + 0.27, z, {parent: inner, cast: false}); box(s.B * 0.8, 0.12, 0.3, 'metal', 0, s.F + 0.1, z + 1.6, {parent: inner, cast: false}); }
      box(1.2, 1.0, 1.2, 'white', 0, s.F + 0.53, s.L - 3, {parent: inner});
    } else { // FLNG «Прелюд»
      hull(s, inner, 3.2);
      house(inner, 0, s.F, 3.0, 6.2, 4.4, 4.0); house(inner, 0, s.F + 4.4, 3.0, 4, 1.2, 2.2);
      const r = rnd(31), cols = ['metal', 'yellowL', 'white', 'quayD'];
      for (let z = 7.5; z < s.L - 8; z += 2.6) for (const xx of [-2, 0.2, 2.2]) { const h = 1.2 + r() * 2.2; box(1.9, h, 2.2, cols[Math.floor(r() * 4)], xx, s.F + h / 2 + 0.03, z, {parent: inner, r: 0.04}); }
      for (let z = 8; z < s.L - 8; z += 6) cyl(0.12, 0.12, 6.6, 'metal', 0, s.F + 0.25, z, {parent: inner, seg: 6, rot: [0, 0, Math.PI / 2]});
      cyl(1.3, 1.3, 2.2, 'dark', 0, s.F + 1.13, s.L - 5.5, {parent: inner, seg: 12});
      const ft = cyl(0.25, 0.45, 7.5, 'red', 0, s.F + 3.8, s.L - 1.6, {parent: inner, seg: 6});
      o.flame = add(blob(0.55, 12, 0.3, 1.5, 1, 1.6, 1), 'flame', 0, s.F + 8.2, s.L - 1.6, {parent: inner, mat: {emissive: 1, ei: 1.0}, cast: false, recv: false});
    }
    // кильватер (пока корабль идёт)
    o.wake = add(new THREE.PlaneGeometry(s.B * 0.9, 12).rotateX(-Math.PI / 2), 'white', 0, 0.12, -6, {parent: g, mat: {water: 1, opacity: 0.5}, cast: false, ro: 6});
    ships[s.key] = o;
  }
  // платформа для катамарана: опора-ферма на дне и верхнее строение
  const PS = SH.p5, pz = ZS + PS.L - 6.5;
  for (const dx of [-1.8, 1.8]) for (const dz of [-2.6, 2.6]) cyl(0.28, 0.4, 2.4 - BED, 'yellowL', PS.x + dx, (2.4 + BED) / 2, pz + dz, {seg: 8});
  for (const dz of [-2.6, 2.6]) box(4.2, 0.3, 0.3, 'yellowL', PS.x, 1.5, pz + dz, {cast: false});
  const top = new THREE.Group(); top.position.set(PS.x, 2.45, pz); scene.add(top);
  box(6.6, 0.5, 7.4, 'quayD', 0, 0.25, 0, {parent: top}); box(4.4, 1.6, 3.0, 'white', 0, 1.33, -1.8, {parent: top}); box(2.0, 1.2, 2.4, 'boxA', -1.1, 1.13, 2.0, {parent: top});
  cyl(0.35, 0.6, 3.6, 'red', 1.4, 2.33, 2.2, {parent: top, seg: 4}); box(3, 0.12, 3, 'yellowL', 1.0, 3.0 + 0.03, -1.8, {parent: top, cast: false});
  // «Титаник»
  const tit = new THREE.Group(); scene.add(tit);
  { const s = {L: 26.9, B: 2.8, D: 1.0, F: 1.4, hull: 'titanB', deck: 'woodP'}; hull(s, tit, 3);
    house(tit, 0, s.F, s.L * 0.48, 2.4, 1.3, s.L * 0.55, 'white');
    for (let k = 0; k < 4; k++) { const fz = s.L * 0.27 + k * s.L * 0.13; const f = cyl(0.42, 0.45, 2.4, 'funnel', 0, s.F + 2.4, fz, {parent: tit, seg: 10, rot: [-0.18, 0, 0]}); cyl(0.43, 0.43, 0.4, 'titanB', 0, s.F + 3.65, fz - 0.21, {parent: tit, seg: 10, rot: [-0.18, 0, 0]}); }
    for (const z of [3, s.L - 3]) cyl(0.06, 0.06, 4.5, 'woodD', 0, s.F + 2.2, z, {parent: tit, seg: 4}); }
  // буксиры у носа «Прелюда» и тросы
  const P1 = SH.p1, tugs = [], ropes = [];
  [[-3.2, 9.5], [0, 12], [3.2, 9.5]].forEach(([dx, dz], i) => { const g = new THREE.Group(); g.position.set(P1.x + dx, 0, ZS + P1.L + dz); scene.add(g);
    hull({L: 3.2, B: 1.3, D: 0.5, F: 0.5, hull: 'tug', deck: 'dark'}, g, 1.2); house(g, 0, 0.5, 1.9, 0.9, 0.7, 0.9); funnel(g, 0, 0.5, 1.2, 0.18, 0.7, 'dark'); tugs.push({g, dx, dz, i});
    const rope = cyl(0.05, 0.05, 1, 'rope', 0, 0, 0, {parent: scene, seg: 4, cast: false}); ropes.push(rope); });
  const smk = smoke(-12, SH.p2.F + 0.5, ZS + 26, 7, 1.6);
  // рулетки длины: жёлтая лента на воде у правого борта
  const tapes = {};
  for (const s of SHIPS) { const x = tapeX(s);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 1), new THREE.MeshBasicMaterial({color: '#ffd23a'})); m.position.set(x, 0.3, ZS); scene.add(m);
    const caps = [0, 1].map((e) => cyl(0.1, 0.1, 1.2, 'dark', x, 0.65, ZS + e * s.L, {seg: 6, cast: false}));
    tapes[s.key] = (u) => { m.scale.z = Math.max(0.001, s.L * u); m.position.z = ZS + s.L * u / 2; m.visible = u > 0.005; caps[0].visible = u > 0.005; caps[1].visible = u > 0.97; }; }
  const clouds = [cloud(sky, -40, 30, -140, 4.0, 51), cloud(sky, 10, 34, -160, 4.5, 52), cloud(sky, 60, 28, -120, 3.2, 53), cloud(sky, -90, 32, -60, 4.0, 54), cloud(sky, 40, 36, 150, 4.2, 55), cloud(sky, -30, 30, 170, 3.6, 56)];

  const animate = (q) => {
    const t = q.t;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.25 + 0.06 * i); });
    for (const s of SHIPS) { const o = ships[s.key], v = s.key === 'p1' ? 1 : (q[s.key] ?? 0), a = sm(v), mv = v > 0.002 && v < 0.998;
      o.g.visible = v > 0.002; o.g.position.z = ZS - 42 * (1 - a); o.wake.visible = mv; o.wake.material.opacity = 0.45;
      tapes[s.key](q['L' + s.key.slice(1)] ?? 0); }
    // хук и финал: «Прелюд» встаёт на корму
    const st = q.stand ?? 0, th = sm(st) * Math.PI / 2, L1 = SH.p1.L; ships.p1.g.rotation.x = th; ships.p1.g.position.set(SH.p1.x, L1 * Math.sin(th) + sm(st) * 0.6, ZS + L1 - L1 * Math.cos(th));
    // катамаран снимает верхнее строение: +1.3 вверх
    const lift = sm(q.lift5 ?? 0); top.position.y = 2.45 + 1.3 * lift; top.visible = true;
    // контейнеры растут по отсекам от кормы к носу
    const bx = q.box4 ?? 0, bays = ships.p4.bays; bays.forEach((bg, i) => { const u = sm(bx * (bays.length + 4) - i); bg.scale.y = Math.max(0.001, u); bg.visible = u > 0.01; });
    // «Титаник» подходит по проходу между p4 и p3 и встаёт кормой на линию
    const tv = q.titan3 ?? 0; tit.visible = tv > 0.002; tit.position.set(-35.5, 0, ZS - 40 * (1 - sm(tv)));
    // «Сиуайз Джайент»: тонет и поднимается
    const sk = sm(q.sink2 ?? 0) * (1 - sm(q.raise2 ?? 0)); const g2 = ships.p2.inner; g2.position.y = -1.35 * sk; g2.rotation.z = 0.05 * sk; g2.rotation.x = -0.012 * sk;
    smk(t, (q.sink2 ?? 0) > 0.02 ? Math.min(1, sk * 1.6) : 0);
    // буксиры: tug 0 — у носа с тросами, 1 — ушли
    const tg = sm(q.tug ?? 0), bow = new THREE.Vector3(P1.x, 0.9, ZS + P1.L - 0.4);
    tugs.forEach(({g, dx, dz}, i) => { g.position.set(P1.x + dx * (1 + 2.5 * tg), 0, ZS + P1.L + dz + 22 * tg); g.rotation.y = dx * 0.08 * tg; });
    ropes.forEach((r, i) => { const tp = tugs[i].g.position, a = new THREE.Vector3(tp.x, 0.75, tp.z - 0.2), mid = a.clone().add(bow).multiplyScalar(0.5), len = a.distanceTo(bow);
      r.position.copy(mid); r.scale.set(1, len, 1); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.clone().sub(bow).normalize()); r.visible = tg < 0.02 && st < 0.01; });
    // факел
    const fl = q.fl1 ?? 0, f = ships.p1.flame; f.visible = fl > 0.02; f.scale.setScalar(Math.max(0.01, fl) * (1 + 0.12 * Math.sin(t * 9) + 0.08 * Math.sin(t * 23)));
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
