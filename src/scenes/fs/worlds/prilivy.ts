// @ts-nocheck
// Мир «Топ-5 самых высоких приливов» (15.12, «Энциклопедия!»): гавань в заливе-воронке (как Фанди), 1 ед. = 1 м.
// Залив сужается к берегу (воронка, красные песчаниковые обрывы, ели наверху). В гавани между двумя молами —
// деревянный причал на сваях (настил на 17,5 м), лестница, лодки на илистом дне, мерная рейка 0–18 м с метками мест.
// В заливе — остров с часовней на отмели и «цветочные горшки» (скалы-столбы с елями). Уровень воды wl (м).
// q: t, wl (уровень воды, м), mk (сколько меток мест на рейке 0..5), bore (0..1 — вал прилива идёт к гавани; 0 = нет),
//    ice (0..1 — льдины заплывают в гавань), arr (0..1 стрелка прилива в заливе)
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, hash3, house} from '../kit';

export const NEAR = 0.5;
export const LV = [13.4, 14, 15, 16, 16.3]; // №5..№1
const TOP = 19, DECK = 17.5, BW = 14; // плато, настил, полуширина гавани (оси молов)
const halfW = (z) => 24 + Math.max(0, -z - 30) * 0.55;
const floorY = (z) => (z > -40 ? lerp(1.3, -0.9, (20 - z) / 60) : -0.9 - Math.min(9, (-40 - z) * 0.06));
const ISL = [-34, -118];
export function S(x, z) {
  let f = floorY(z) + 0.25 * (vnoise(x * 0.12, 1, z * 0.12) - 0.5);
  const di = Math.hypot(x - ISL[0], (z - ISL[1]) * 0.7);
  f = Math.max(f, 0.9 - 0.02 * di * di / 30 - Math.max(0, di - 22) * 0.05); // отмель вокруг острова
  const u = Math.max(Math.abs(x) - halfW(z), z - 42);
  const top = TOP + 1.2 * vnoise(x * 0.05, 2, z * 0.05) + Math.max(0, u - 30) * 0.04;
  return lerp(f, top, sm((u + 2) / 7));
}
const RUL = [6, -4]; // рейка
const BOATS = [[-3, 6, 0.3, '#c8483a'], [3.5, -2, -0.25, '#3f7fb8'], [-4.5, -11, 0.15, '#e8c24a']];
const STACKS = [[0, -70, 13], [1, -86, 15], [-1, -100, 11]].map(([o, z, h]) => [halfW(z) - 7 + o * 2, z, h]);
export const T = {
  ruler: [RUL[0] + 0.5, 8, RUL[1] + 0.3], deck: [-10, DECK, 8], ladder: [-7.6, 6, 2], boat: [BOATS[0][0], 1.5, BOATS[0][1]],
  island: [ISL[0], 8, ISL[1]], stack: [STACKS[0][0], 8, STACKS[0][1]], light: [BW + 0.5, DECK + 7, -36], bay: [0, 2, -200],
  ice: [1, 1, -6], wall: [BW - 1.6, 8, 6],
  m5: [RUL[0] + 0.3, LV[0], RUL[1] + 0.3], m4: [RUL[0] + 0.3, LV[1], RUL[1] + 0.3], m3: [RUL[0] + 0.3, LV[2], RUL[1] + 0.3], m2: [RUL[0] + 0.3, LV[3], RUL[1] + 0.3], m1: [RUL[0] + 0.3, LV[4], RUL[1] + 0.3],
};
export const ORBITS = {
  hook: {c: [-1, 11, -12], r: [50, 40], h: [18, 10], a: [-48, 18], fov: 42},
  mid: {c: [2, 14, -2], r: [30, 24], h: [9, 6], a: [40, -5], fov: 42},
  fin: {c: [-1, 11, -12], r: [40, 50], h: [10, 18], a: [18, -48], fov: 42},
};
const oEnd = (o) => { const a = o.a[1] * Math.PI / 180; return {pos: [o.c[0] + o.r[1] * Math.sin(a), o.c[1] + o.h[1], o.c[2] + o.r[1] * Math.cos(a)], look: [...o.c], fov: o.fov}; };
export const CAMS = {
  hookEnd: oEnd(ORBITS.hook), midEnd: oEnd(ORBITS.mid),
  low: {pos: [6, 4, 34], look: [-3, 3, 0], fov: 42},
  low2: {pos: [3, 9, 38], look: [-4, 9, 0], fov: 42},
  rise: {pos: [3, 22, 38], look: [-5, 15, 0], fov: 42},
  wide: {pos: [3, 34, 47], look: [0, 6, -20], fov: 44},
  gauge: {pos: [12, 22, 24], look: [5, 16, -4], fov: 42},
  gauge2: {pos: [9, 22, 30], look: [4, 16, -4], fov: 42},
  island: {pos: [-6, 26, -20], look: [-34, 3, -118], fov: 42},
  bore: {pos: [8, 28, 30], look: [0, 2, -70], fov: 44},
  ice: {pos: [9, 22, 34], look: [0, 14, -6], fov: 42},
  top: {pos: [0, 230, 120], look: [0, 0, -150], fov: 44},
  stacks: {pos: [16, 22, -20], look: [halfW(-86) - 7, 7, -86], fov: 42},
  cover: {pos: [9, 22, 38], look: [-2, 16, -2], fov: 42},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 110; scene.fog.far = 560; }
  const K = makeKit(scene, {mud: '#7a4e3c', mudW: '#5f3e33', sandst: '#b7604a', sandst2: '#c97a5a', sandst3: '#9a4c3c', grassT: '#7fa85a',
    stoneL: '#c9c0b2', stoneW: '#6d6a5c', weed: '#4c5a3a', plank: '#9a7048', plankD: '#6e4c32', pile: '#5a4636', tapeY: '#ffd23a', dark: '#2f3238',
    hullW: '#f2eee4', cabin: '#f4f1ea', lhR: '#c8483a', lhW: '#f6f2ea', trap: '#c98a4a', buoy: '#f07a2a', chapel: '#e9e2d4', iceW: '#eef6fb',
    mk5: '#7fb8e8', mk4: '#8fd08a', mk3: '#f0b040', mk2: '#f07a5a', mk1: '#ff4a3a', arrowY: '#ffe08a'});
  const {add, box, cyl, blob, M} = K;

  // ── рельеф: сетка с цветом вершин (ил, обрывы с полосами слоёв, трава наверху)
  { const X0 = -360, X1 = 360, Z0 = 160, Z1 = -560; const P = [], C = [], I = []; const c = new THREE.Color();
    const cm = new THREE.Color('#7a4e3c'), cw = new THREE.Color('#5f3e33'), cs = [new THREE.Color('#b7604a'), new THREE.Color('#c97a5a'), new THREE.Color('#9a4c3c')], cg = new THREE.Color('#7fa85a'), cg2 = new THREE.Color('#5f8f4a'), csand = new THREE.Color('#c8a27a');
    const xs = [], zs = []; for (let x = X0; x <= X1 + 1e-6;) { xs.push(x); x += Math.abs(x) < 70 ? 1.5 : 5; }
    for (let z = Z0; z >= Z1 - 1e-6;) { zs.push(z); z -= z > -150 && z < 60 ? 1.5 : 5; }
    const nx = xs.length - 1, nz = zs.length - 1;
    for (const z of zs) for (const x of xs) { const y = S(x, z); P.push(x, y, z);
      const u = Math.max(Math.abs(x) - halfW(z), z - 42), di = Math.hypot(x - ISL[0], (z - ISL[1]) * 0.7);
      if (y > TOP - 0.6 && u > 3) c.copy(cg).lerp(cg2, vnoise(x * 0.08, 3, z * 0.08));
      else if (u > -2.5) c.copy(cs[0]).lerp(cs[1], vnoise(x * 0.06, y * 0.08, z * 0.06)).lerp(cs[2], 0.5 * vnoise(x * 0.03, 7, z * 0.03));
      else if (di < 30) c.copy(csand).lerp(cm, sm((di - 18) / 12));
      else c.copy(cm).lerp(cw, vnoise(x * 0.2, 5, z * 0.2));
      C.push(c.r, c.g, c.b); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, cc = a + nx + 1, d = cc + 1; I.push(a, cc, b, b, cc, d); }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { const p = g.attributes.position, cl = g.attributes.color; for (let i = 0; i < p.count; i += 3) for (const at of [p, cl]) { const t = [at.getX(i + 1), at.getY(i + 1), at.getZ(i + 1)]; at.setXYZ(i + 1, at.getX(i + 2), at.getY(i + 2), at.getZ(i + 2)); at.setXYZ(i + 2, ...t); } g.computeVertexNormals(); }
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1})); m.receiveShadow = true; scene.add(m); }

  // ── молы: мокрый низ (водоросли до отметки прилива), светлый верх, плиты-крышки
  const mole = (x, z0, z1) => { const L = z0 - z1, zc = (z0 + z1) / 2;
    box(4, 19.5, L, 'stoneW', x, 6.75, zc, {r: 0.1});
    box(4.02, 2.2, L - 0.02, 'stoneL', x, 16.5 + 1.1, zc, {r: 0.05});
    box(4.4, 0.45, L + 0.3, 'stoneL', x, 18.7 + 0.225 - 0.15, zc, {r: 0.08});
    for (let z = z0 - 2; z > z1 + 1; z -= 6) box(0.5, 0.9, 0.5, 'dark', x - Math.sign(x) * 1.6, 19.2, z, {r: 0.1}); // кнехты
  };
  mole(-BW - 2, 44, -30); mole(BW + 2, 44, -38);
  // маяк на конце правого мола
  { const x = BW + 2, z = -35, y0 = 19.03; cyl(1.3, 1.6, 3, 'lhW', x, y0 + 1.5, z, {seg: 12}); cyl(1.1, 1.3, 3, 'lhR', x, y0 + 4.5, z, {seg: 12}); cyl(0.95, 1.1, 2.4, 'lhW', x, y0 + 7.2, z, {seg: 12});
    cyl(1.25, 1.25, 0.2, 'dark', x, y0 + 8.5, z, {seg: 12}); cyl(0.7, 0.7, 1.2, 'lamp', x, y0 + 9.2, z, {seg: 10, mat: {emissive: true, win: true, ei: 1}}); add(new THREE.ConeGeometry(1.0, 1.1, 10), 'lhR', x, y0 + 10.35, z); }

  // ── причал на сваях вдоль левого мола
  const WX0 = -12, WX1 = -7.6, WZ0 = 18, WZ1 = -14;
  box(WX1 - WX0, 0.35, WZ0 - WZ1, 'plank', (WX0 + WX1) / 2, DECK - 0.175, (WZ0 + WZ1) / 2, {r: 0.04});
  for (let z = WZ0 - 0.6; z > WZ1; z -= 3.2) for (const x of [WX0 + 0.6, (WX0 + WX1) / 2, WX1 - 0.4]) {
    const fy = S(x, z) - 0.6, H = DECK - 0.35 - fy;
    const wetH = Math.min(H, 16.3 - fy);
    cyl(0.24, 0.27, wetH, 'weed', x, fy + wetH / 2, z, {seg: 8});
    cyl(0.22, 0.22, H - wetH, 'pile', x, fy + wetH + (H - wetH) / 2, z, {seg: 8});
  }
  for (const z of [WZ0, WZ1]) box(WX1 - WX0, 0.12, 0.12, 'plankD', (WX0 + WX1) / 2, DECK + 1.0, z, {r: 0.02});
  for (let z = WZ0; z >= WZ1; z -= 4) { cyl(0.07, 0.07, 1.1, 'plankD', WX1 - 0.1, DECK + 0.55, z, {seg: 5}); }
  box(0.1, 0.1, WZ0 - WZ1, 'plankD', WX1 - 0.1, DECK + 1.05, (WZ0 + WZ1) / 2, {r: 0.02});
  // лестница с настила на дно
  { const z = 2, x = WX1 + 0.25, fy = S(x, z); for (const dz of [-0.35, 0.35]) cyl(0.05, 0.05, DECK - fy, 'dark', x, (DECK + fy) / 2, z + dz, {seg: 5});
    for (let y = fy + 0.4; y < DECK; y += 0.45) cyl(0.035, 0.035, 0.7, 'dark', x, y, z, {seg: 5, rot: [Math.PI / 2, 0, 0]}); }
  // ловушки для омаров, бочки, фонари, сарай
  { const r = rnd(9); for (let i = 0; i < 9; i++) box(0.9, 0.5, 0.6, 'trap', WX0 + 0.8 + r() * 1.6, DECK + 0.25 + (i % 3 === 2 ? 0.5 : 0), WZ0 - 3 - Math.floor(i / 3) * 1.1 - r() * 0.2, {r: 0.05, rot: [0, r() * 0.4, 0]});
    for (let i = 0; i < 3; i++) cyl(0.35, 0.35, 0.9, 'barrel', WX0 + 1.2 + i * 0.8, DECK + 0.45, -8, {seg: 10});
    for (const z of [14, 2, -10]) { cyl(0.06, 0.08, 3, 'dark', WX0 + 0.3, DECK + 1.5, z, {seg: 6}); add(new THREE.SphereGeometry(0.22, 10, 8), 'lamp', WX0 + 0.3, DECK + 3.1, z, {cast: false, mat: {emissive: true, win: true, ei: 1}}); }
    const sh = new THREE.Group(); sh.position.set(-10, DECK, -12); scene.add(sh); box(3.4, 2.6, 3.2, 'lhR', 0, 1.3, 0, {parent: sh, r: 0.05});
    const rs = new THREE.Shape(); rs.moveTo(-2, 0); rs.lineTo(2, 0); rs.lineTo(0, 1.3); rs.closePath(); const rf = add(new THREE.ExtrudeGeometry(rs, {depth: 3.6, bevelEnabled: false}), 'dark', 0, 2.6, -1.8, {parent: sh});
    box(1.0, 1.8, 0.08, 'lhW', 0.6, 0.9, 1.62, {parent: sh, r: 0.02}); }
  // буи на воде (поплавки) не нужны — вместо них оранжевые буи висят на причале
  for (const z of [10, 6]) add(new THREE.SphereGeometry(0.35, 10, 8), 'buoy', WX1 + 0.2, DECK - 0.8, z, {cast: false});

  // ── деревня на плато за гаванью, ели по краям залива
  { const r = rnd(21); [[-24, 54], [-14, 58], [-4, 56], [7, 59], [17, 55], [27, 58], [-30, 68], [12, 72]].forEach(([x, z], i) => {
      const g = new THREE.Group(); g.position.set(x, S(x, z) - 0.05, z); g.rotation.y = (r() - 0.5) * 0.4; g.scale.setScalar(1.15); scene.add(g); house(K, 0, -3, 3, {parent: g, wall: ['wall', 'lhW', 'shutter', 'wall'][i % 4]}); }); }
  { const r = rnd(44); for (let i = 0; i < 260; i++) { const z = lerp(30, -330, r() ** 0.8), side = r() < 0.5 ? -1 : 1, x = side * (halfW(z) + 4 + r() * 40); const y = S(x, z);
      if (y < TOP - 1 || (Math.abs(x) < 34 && z > 26 && z < 90) || (Math.abs(x) < 80 && z > -25)) continue; K.fir(x, y - 0.1, z, 2.2 + r() * 1.8); } }
  // скалы-«цветочные горшки»: узкие у основания, с елями наверху
  for (const [x, z, h] of STACKS) {
    const g = new THREE.Group(); g.position.set(x, S(x, z) - 0.5, z); scene.add(g);
    const pts = [[2.2, 0], [1.6, 2], [1.7, 4.5], [2.6, h * 0.6], [3.2, h - 0.6], [2.8, h], [0, h]].map(([a, b]) => new THREE.Vector2(a, b));
    add(new THREE.LatheGeometry(pts, 9), 'sandst', 0, 0, 0, {parent: g});
    add(new THREE.CylinderGeometry(2.9, 2.9, 0.4, 9), 'grassT', 0, h + 0.15, 0, {parent: g});
    for (let k = 0; k < 4; k++) K.fir(x + Math.cos(k * 1.7) * 1.5, S(x, z) - 0.5 + h + 0.2, z + Math.sin(k * 1.7) * 1.5, 1.2 + (k % 2) * 0.5);
  }
  // остров с часовней на отмели
  { const [x, z] = ISL; const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    add(blob(12, 77, 0.2, 1.2, 1.4, 0.7, 1.2, 1), 'sandst', 0, 2, 0, {parent: g});
    add(blob(8, 78, 0.18, 1.3, 1.3, 0.45, 1.2, 1), 'grassT', 0, 8.6, 0, {parent: g});
    box(4, 5, 7, 'chapel', 0, 14, 0, {parent: g, r: 0.08}); add(new THREE.ConeGeometry(1.3, 5, 4).rotateY(Math.PI / 4), 'dark', 0, 19.8, -2.5, {parent: g});
    box(2.2, 3.2, 2.2, 'chapel', 0, 17.7, -2.5, {parent: g, r: 0.05});
    const rs = new THREE.Shape(); rs.moveTo(-2.3, 0); rs.lineTo(2.3, 0); rs.lineTo(0, 1.8); rs.closePath(); add(new THREE.ExtrudeGeometry(rs, {depth: 7.4, bevelEnabled: false}), 'roof', 0, 16.5, -3.7, {parent: g});
    for (let k = 0; k < 5; k++) K.fir(x + 6 * Math.cos(k * 1.3 + 1), 10.6, z + 5 * Math.sin(k * 1.3 + 1), 1.4);
  }

  // ── мерная рейка 0–18 м на бетонном столбе + метки мест
  { const [x, z] = RUL; const fy = S(x, z) - 0.8; box(1.0, 19 - fy, 1.0, 'stoneL', x, (19 + fy) / 2, z, {r: 0.06});
    box(0.6, 18.2, 0.08, 'tapeY', x, 9.1, z + 0.55, {r: 0.01, cast: false, mat: {emissive: true, ei: 0.25}});
    for (let y = 1; y <= 18; y++) box(y % 5 ? 0.3 : 0.55, 0.1, 0.05, 'dark', x - (y % 5 ? 0.15 : 0.025), y, z + 0.62, {r: 0.01, cast: false}); }
  const marks = LV.map((y, i) => { const g = new THREE.Group(); g.position.set(RUL[0] + 0.3, y, RUL[1] + 0.68); scene.add(g);
    box(2.6, 0.22, 0.06, 'mk' + (5 - i), 1.3, 0, 0, {parent: g, r: 0.02, cast: false, mat: {emissive: true, ei: 0.35}});
    add(new THREE.ConeGeometry(0.28, 0.5, 3).rotateZ(Math.PI / 2), 'mk' + (5 - i), 2.75, 0, 0, {parent: g, cast: false, mat: {emissive: true, ei: 0.35}});
    return g; });

  // ── лодки: на дне кренятся, на воде стоят ровно
  const boats = BOATS.map(([x, z, ry, col], i) => { const g = new THREE.Group(); scene.add(g); const inner = new THREE.Group(); g.add(inner);
    const sh = new THREE.Shape(); sh.moveTo(-1.2, -3.4); sh.lineTo(1.2, -3.4); sh.lineTo(1.35, 2.2); sh.quadraticCurveTo(0.9, 3.6, 0, 4.2); sh.quadraticCurveTo(-0.9, 3.6, -1.35, 2.2); sh.closePath();
    const hg = new THREE.ExtrudeGeometry(sh, {depth: 1.3, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.3, bevelSegments: 1}); hg.rotateX(-Math.PI / 2); hg.translate(0, 0.3, 0);
    add(hg, col, 0, 0, 0, {parent: inner, material: new THREE.MeshStandardMaterial({color: col, flatShading: true, roughness: 0.8})});
    box(2.4, 0.18, 6.6, 'hullW', 0, 1.95, 0.3, {parent: inner, r: 0.05});
    box(1.9, 1.5, 2.0, 'cabin', 0, 2.6, -0.6, {parent: inner, r: 0.08}); box(1.95, 0.5, 1.4, 'glassDark', 0, 2.95, -0.55, {parent: inner, r: 0.04, cast: false});
    box(2.1, 0.12, 2.2, 'dark', 0, 3.4, -0.6, {parent: inner, r: 0.03});
    cyl(0.07, 0.08, 4.2, 'dark', 0, 4.5, 1.2, {parent: inner, seg: 6}); cyl(0.05, 0.05, 2.2, 'dark', 0, 5.6, 1.2, {parent: inner, seg: 5, rot: [0, 0, Math.PI / 2]});
    for (let k = 0; k < 3; k++) box(0.8, 0.45, 0.6, 'trap', -0.5 + k * 0.5, 2.15, 2.3 + (k % 2) * 0.3, {parent: inner, r: 0.04});
    g.position.set(x, 0, z); g.rotation.y = ry; return {g, inner, x, z, i}; });

  // ── льдины (Унгава): заплывают из залива
  const ice = []; { const r = rnd(66); for (let i = 0; i < 9; i++) ice.push({m: add(blob(1.6 + r() * 1.4, 400 + i, 0.25, 1.2, 1.4, 0.35, 1.2, 1), 'iceW', 0, 0, 0, {}), x: lerp(-8, 10, r()), z: lerp(-24, 12, r()), z0: -140 - r() * 60, x0: lerp(-30, 30, r()), ph: r() * 6}); }

  // ── вода: сетка у гавани (для вала прилива) + дальняя плоскость; цвет — мутный от ила
  const WM = new THREE.MeshStandardMaterial({color: '#5f8a8e', roughness: 0.25, metalness: 0.15, transparent: true, opacity: 0.9, depthWrite: false, flatShading: false});
  const NX = 70, NZ = 90, WX = 260, WZA = 40, WZB = -200;
  const wg = new THREE.PlaneGeometry(2 * WX, WZA - WZB, NX, NZ); wg.rotateX(-Math.PI / 2); wg.translate(0, 0, (WZA + WZB) / 2);
  const wmesh = new THREE.Mesh(wg, WM); wmesh.renderOrder = 5; wmesh.receiveShadow = true; scene.add(wmesh); const wp = wg.attributes.position, wz = []; for (let i = 0; i < wp.count; i++) wz.push(wp.getZ(i));
  const far = new THREE.Mesh(new THREE.PlaneGeometry(1400, 900), WM); far.rotation.x = -Math.PI / 2; far.position.set(0, 0, WZB - 450); far.renderOrder = 5; scene.add(far);
  // пена на гребне вала
  const foam = new THREE.Mesh(new THREE.BoxGeometry(2 * WX, 0.6, 2), new THREE.MeshStandardMaterial({color: '#eef4f2', roughness: 1, transparent: true, opacity: 0.85, depthWrite: false})); foam.renderOrder = 6; scene.add(foam);

  const fb = []; { const r = rnd(88); for (let i = 0; i < 70; i++) fb.push({m: add(blob(0.9 + r() * 0.8, 500 + i, 0.3, 1.4, 1.6, 0.45, 1.0, 0), 'iceW', 0, 0, 0, {cast: false}), u: r() * 2 - 1, dz: (r() - 0.5) * 2.5, ph: r() * 6}); }
  // ── стрелка прилива в заливе (вид сверху)
  const arrG = new THREE.Group(); scene.add(arrG);
  const curve = new THREE.CatmullRomCurve3([[0, 24, -430], [0, 24, -300], [0, 24, -170], [0, 24, -60]].map((p) => new THREE.Vector3(...p)));
  const arrT = add(new THREE.TubeGeometry(curve, 60, 7, 8), 'arrowY', 0, 0, 0, {parent: arrG, cast: false, recv: false, mat: {emissive: true, ei: 0.55}});
  const arrH = add(new THREE.ConeGeometry(16, 26, 10), 'arrowY', 0, 0, 0, {parent: arrG, cast: false, recv: false, mat: {emissive: true, ei: 0.55}});
  const tIdx = arrT.geometry.index.count;
  const clouds = [K.cloud(sky, -120, 90, -260, 9, 51), K.cloud(sky, 60, 105, -300, 11, 52), K.cloud(sky, 170, 85, -240, 8, 53), K.cloud(sky, -40, 120, -340, 12, 54)];

  const animate = (q) => {
    const t = q.t ?? 0, wl = q.wl ?? 16, bore = q.bore ?? 0;
    clouds.forEach((g, k) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.6 + 0.2 * k); });
    // вал: перед фронтом zf вода ниже на 1,4 м; позади — wl
    const zf = lerp(-200, 30, bore), on = bore > 0.001 && bore < 0.999;
    for (let i = 0; i < wp.count; i++) { const x = wp.getX(i), z = wz[i];
      let y = wl + 0.08 * Math.sin(x * 0.21 + t * 1.3) * Math.cos(z * 0.17 - t);
      if (on) { const d = z - zf; y += d > 0 ? -1.4 : 0; y += 1.3 * Math.exp(-(((d + 1.2) / 2.2) ** 2)); }
      wp.setY(i, y); }
    wp.needsUpdate = true; wg.computeVertexNormals();
    far.position.y = wl;
    foam.visible = false; fb.forEach((o) => { o.m.visible = on; if (!on) return; const hw = halfW(zf) - 1; o.m.position.set(o.u * hw, wl + 0.35 + 0.15 * Math.sin(t * 3 + o.ph), zf - 1.0 + o.dz); o.m.rotation.y = o.ph + t * 0.5; }); foam.position.set(0, wl + 0.6, zf - 0.6);
    // метки мест на рейке
    const mk = q.mk ?? 0; marks.forEach((g, i) => { const s = sm(mk - i); g.visible = s > 0.01; g.scale.set(Math.max(0.001, s), 1, 1); });
    // лодки
    for (const b of boats) { const fy = S(b.x, b.z) - 0.1, fl = wl - 0.8; const y = Math.max(fy, fl + 0.06 * Math.sin(t * 1.1 + b.i));
      const g = sm((fy - fl + 0.2) / 0.6); b.g.position.y = y; b.inner.rotation.z = (b.i % 2 ? 1 : -1) * 0.16 * g + (1 - g) * 0.03 * Math.sin(t * 0.9 + b.i); b.inner.rotation.x = (1 - g) * 0.02 * Math.sin(t * 0.7 + b.i * 2); }
    // льдины
    const ic = sm(q.ice ?? 0); ice.forEach((o, k) => { const x = lerp(o.x0, o.x, ic), z = lerp(o.z0, o.z, ic), fy = S(x, z) + 0.3; o.m.visible = ic > 0.002; o.m.position.set(x, Math.max(fy, wl + 0.05 * Math.sin(t + o.ph)), z); o.m.rotation.y = o.ph + ic * 0.6; });
    // стрелка
    { const a = q.arr ?? 0; arrG.visible = a > 0.005; const u = Math.max(0.02, Math.min(1, a)); arrT.geometry.setDrawRange(0, Math.floor(tIdx * u / 6) * 6);
      const p = curve.getPointAt(u), d = curve.getTangentAt(u); arrH.position.copy(p).addScaledVector(d, 10); arrH.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); }
  };
  animate({t: 0, wl: 16});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
