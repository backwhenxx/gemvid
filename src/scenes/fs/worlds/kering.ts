// @ts-nocheck
// Мир «Как устроен штормовой барьер Масланткеринг» (09.12, «Энциклопедия!»), 1 ед. = 10 м. Река вдоль z (море — к −z, город — к +z),
// берега x = ±18, линия барьера z = 0. У каждого берега — сухой док (x 18…22.6, z −0.8…46) с дверью со стороны реки.
// Ворота + рычаг-ферма — жёсткий треугольник на шаре J = (∓31.5, 1.2, 12). Закрыты: ворота x 0.2…21 на z = 0; открыты: повернуты
// на 90° и лежат в доке вдоль x = ∓19.5 (z 22.5…43.3). Подъём/посадка — наклон вокруг шара (ворота идут вверх-вниз целиком).
// q: dw (вода в доках 0..1), door (двери доков опущены 0..1), lift (всплыли 0..1), s (поворот 0 — в доке, 1 — закрыты),
// fill (балласт внутри 0..1), surge (море +0..1 → +3 м), ship (контейнеровоз 0..1), r (рулетка 210 м 0..1), storm (облака темнеют 0..1).
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp} from '../kit';

export const NEAR = 2;
const JX = 31.5, JZ = 12, JY = 1.2, U0 = 10.5, U1 = 31.3, GB = -1.75, GH = 2.3, GT = 0.6, LAND = 0.5, BED = -2.2, FLOOR = -1.8;
const LIFT = 0.55, SURGE = 0.3, COAST = -110;

export const CAMS = {
  hook: {pos: [-3, 8, 52], look: [-19.5, 0.2, 33], fov: 42},
  hook2: {pos: [2, 16, 66], look: [-14, 0, 28], fov: 42},
  wide: {pos: [22, 62, 96], look: [0, 0, 6], fov: 40},
  dock: {pos: [-7, 9, 52], look: [-20, 0, 32], fov: 42},
  sea: {pos: [8, 14, 34], look: [-2, 3, -70], fov: 44},
  pc: {pos: [-27, 6.5, 20], look: [-38, 1.0, 4], fov: 42},
  flood: {pos: [-8, 6.5, 44], look: [-20, -0.5, 32], fov: 42},
  ball: {pos: [-25.5, 4.2, 21], look: [-31.5, 1.2, 12], fov: 42},
  swing: {pos: [2, 70, 62], look: [0, 0, 10], fov: 40},
  meet: {pos: [7, 13, 19], look: [-1, 0.4, 0], fov: 42},
  ballw: {pos: [-16, 22, 40], look: [-14, 0, 10], fov: 42},
  sink: {pos: [1.5, 3.2, -9.5], look: [-5, -0.4, -0.6], fov: 42},
  surge: {pos: [34, 16, -22], look: [2, 0.5, 2], fov: 42},
  back: {pos: [22, 62, 96], look: [0, 0, 6], fov: 40},
  end: {pos: [26, 52, 86], look: [0, 0, 12], fov: 40},
  cover2: {pos: [24, 46, 80], look: [-2, 0, 14], fov: 40},
  cover: {pos: [12, 22, 34], look: [-2, 0, 4], fov: 42},
};
export const T = {
  gateDock: [-19.5, 0.7, 30], dock: [-20.5, -0.6, 12], ball: [-31.5, 1.7, 12], arm: [-26, 2.4, 6], gate: [-9, 0.8, 0], sill: [-2.5, -1.78, -1.5],
  sea: [8, 0.4, -14], river: [8, 0.1, 14], port: [40, 2, 70], ship: [7, 2, 40], computer: [-38, 1.6, 4], inside: [-5, -0.3, -0.7], gateR: [12, 0.8, 0],
};

export function build(scene, sky) {
  const K = makeKit(scene, {gate: '#8a96a3', gateD: '#6d7783', deck: '#5c636d', truss: '#f1ede4', quay: '#b8b0a2', apron: '#a9a59c', floorC: '#c9c3b6',
    sill: '#d8d2c4', bedC: '#7d7a6c', sand: '#e7d6a6', dune: '#d9c896', tank: '#eceae2', cont1: '#c8483a', cont2: '#3f78b8', cont3: '#e6a03c', cont4: '#5d9a5a',
    hullS: '#2f3a4a', hullR: '#a8443a', bridge: '#f3eee4', ballC: '#9aa4ae', ped: '#9c968c', hatch: '#e6a03c', inner: '#59616b', cutC: '#c9b48e', ballast: '#3f86c4', stripe: '#f2c23a'});
  const {add, box, cyl, blob, cloud, tree} = K;
  if (scene.fog) { scene.fog.near = 140; scene.fog.far = 430; }

  // ── земля: плиты-набережные, сверху газон с отступом (без совпадающих граней)
  const land = (x0, x1, z0, z1) => { box(x1 - x0, LAND + 2.7, z1 - z0, 'quay', (x0 + x1) / 2, (LAND - 2.7) / 2, (z0 + z1) / 2, {r: 0.05, cast: false});
    if (x1 - x0 > 2 && z1 - z0 > 2) box(x1 - x0 - 1.2, 0.14, z1 - z0 - 1.2, 'grass', (x0 + x1) / 2, LAND + 0.04, (z0 + z1) / 2, {r: 0.04, cast: false}); };
  for (const sg of [-1, 1]) {
    const X = (a, b) => (sg < 0 ? [-b, -a] : [a, b]);
    land(...X(22.6, 220), COAST, 220);
    land(...X(18, 22.6), 46, 220); land(...X(18, 22.6), COAST, -0.8);
    box(4.6, 0.4, 46.8, 'floorC', sg * 20.3, FLOOR - 0.2, 22.6, {r: 0.02, cast: false}); // дно дока
    for (let z = 2; z < 45; z += 4) box(0.6, 0.05, 0.12, 'stripe', sg * 20.3, FLOOR + 0.03, z, {r: 0.01, cast: false}); // разметка на дне
  }
  box(500, 0.4, 600, 'bedC', 0, BED - 0.2, -100, {r: 0.02, cast: false}); // дно реки и моря
  box(36, 0.5, 3.2, 'sill', 0, FLOOR - 0.25, 0, {r: 0.04}); // бетонный порог
  for (const x of [-16, -8, 0, 8, 16]) box(0.8, 0.06, 3.0, 'stripe', x, FLOOR + 0.02, 0, {r: 0.01, cast: false});
  // берег моря: пляж и дюны
  box(500, 0.5, 10, 'sand', 0, -0.15, COAST - 5, {r: 0.05, cast: false});
  for (const sg of [-1, 1]) box(400, 2.2, 8, 'sand', sg * 220, -0.4, COAST - 5, {r: 0.05, cast: false});
  { const r = rnd(4); for (let i = 0; i < 26; i++) { const x = (r() < 0.5 ? -1 : 1) * (26 + r() * 150); add(blob(3 + r() * 2.5, 300 + i, 0.18, 1.2, 1.6, 0.45, 1.2, 0), 'dune', x, LAND, COAST + 4 + r() * 6, {cast: false}); } }

  // ── порт на правом берегу: штабеля контейнеров, козловые краны; слева — нефтебаки; ветряки у моря
  const turb = [];
  { const r = rnd(7); const C = ['cont1', 'cont2', 'cont3', 'cont4'];
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const h = 1 + Math.floor(r() * 3); box(3.2, 0.26 * h, 0.9, C[(i + j * 3) % 4], 32 + i * 4, LAND + 0.13 * h + 0.06, 56 + j * 2.6, {r: 0.02}); }
    for (let i = 0; i < 4; i++) { const x = 30 + i * 9, z = 50; box(0.3, 4.2, 0.3, 'red', x - 1.6, LAND + 2.1, z, {}); box(0.3, 4.2, 0.3, 'red', x + 1.6, LAND + 2.1, z, {}); box(0.4, 0.4, 7, 'red', x, LAND + 4.4, z + 2.5, {}); box(0.8, 0.5, 0.8, 'white', x, LAND + 4.0, z + 1, {}); }
    for (let i = 0; i < 10; i++) { const x = -36 - (i % 5) * 7, z = 40 + Math.floor(i / 5) * 8; cyl(2.6, 2.6, 1.8, 'tank', x, LAND + 0.9, z, {seg: 16}); cyl(2.65, 2.65, 0.08, 'metal', x, LAND + 1.84, z, {seg: 16}); }
    for (let i = 0; i < 8; i++) { const x = (i % 2 ? 1 : -1) * (34 + Math.floor(i / 2) * 16), z = COAST + 18; cyl(0.18, 0.28, 9, 'white', x, LAND + 4.5, z, {seg: 8});
      const hub = new THREE.Group(); hub.position.set(x, LAND + 9.1, z + 0.35); scene.add(hub); hub.userData.w = 0.5 + 0.1 * i; turb.push(hub);
      for (let k = 0; k < 3; k++) { const g = new THREE.Group(); g.rotation.z = k * 2.094; hub.add(g); box(0.22, 4.2, 0.06, 'white', 0, 2.1, 0, {parent: g, r: 0.02}); } }
    for (let i = 0; i < 40; i++) { const x = (r() < 0.5 ? -1 : 1) * (26 + r() * 80), z = -20 + r() * 120; if (x > 28 && x < 70 && z > 46 && z < 68) continue; if (x < -30 && x > -72 && z > 34 && z < 56) continue; if (Math.abs(x) > 16 && Math.abs(x) < 42 && z > -6 && z < 50) continue; tree(x, LAND, z, 0.9, 0.9, 40 + i); }
    // здание управления у левого шара (там стоит компьютер)
    box(4, 1.6, 3, 'white', -38, LAND + 0.8, 4, {r: 0.05}); box(4.2, 0.12, 3.2, 'deck', -38, LAND + 1.66, 4, {r: 0.02});
    for (let k = 0; k < 4; k++) box(0.6, 0.4, 0.05, 'glass', -39.4 + k * 0.95, LAND + 1.0, 5.53, {cast: false, r: 0.01, mat: {emissive: 1, ei: 1.2, win: true}});
  }

  // ── ворота + ферма: группа на шаре; локально закрытое положение (ворота вдоль x на z = −12)
  const DS = {side: THREE.DoubleSide};
  const sides = [];
  for (const sg of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sg * JX, JY, JZ); scene.add(piv);
    const sx = -sg; const tilt = new THREE.Group(); piv.add(tilt);
    const o = {parent: tilt};
    const Y = (y) => y - JY, Zg = -JZ, L = U1 - U0, cx = sx * (U0 + U1) / 2;
    const W = 1.2, t = 0.08;
    // корпус: дно, палуба, две стенки, торец у берега; внутренний торец открыт (разрез), на морской стенке — окно-разрез
    box(L, t, W, 'gateD', cx, Y(GB + t / 2), Zg, {...o, r: 0.01});
    box(L, t, W, 'deck', cx, Y(GB + GH - t / 2), Zg, {...o, r: 0.01});
    box(L, GH, t, 'gate', cx, Y(GB + GH / 2), Zg + W / 2 - t / 2, {...o, r: 0.01}); // речная стенка
    const WX0 = sx * 24, WX1 = sx * 29; // окно-разрез на морской стенке (ед. от шара)
    const seaWall = (a, b) => { const lo = Math.min(a, b), hi = Math.max(a, b); if (hi - lo > 0.05) box(hi - lo, GH, t, 'gate', (lo + hi) / 2, Y(GB + GH / 2), Zg - W / 2 + t / 2, {...o, r: 0.01}); };
    seaWall(sx * U0, WX0); seaWall(WX1, sx * U1);
    box(Math.abs(WX1 - WX0), 0.5, t, 'gate', (WX0 + WX1) / 2, Y(GB + GH - 0.25), Zg - W / 2 + t / 2, {...o, r: 0.01});
    box(Math.abs(WX1 - WX0), 0.3, t, 'gate', (WX0 + WX1) / 2, Y(GB + 0.15), Zg - W / 2 + t / 2, {...o, r: 0.01});
    for (const x of [WX0, WX1]) box(0.12, GH - 0.78, 0.1, 'cutC', x, Y(GB + 0.3 + (GH - 0.8) / 2), Zg - W / 2 + 0.05, {...o, r: 0.01, cast: false});
    box(Math.abs(WX1 - WX0), 0.1, 0.1, 'cutC', (WX0 + WX1) / 2, Y(GB + GH - 0.5), Zg - W / 2 + 0.05, {...o, r: 0.01, cast: false});
    box(Math.abs(WX1 - WX0), 0.1, 0.1, 'cutC', (WX0 + WX1) / 2, Y(GB + 0.3), Zg - W / 2 + 0.05, {...o, r: 0.01, cast: false});
    box(t, GH, W, 'gate', sx * (U0 + t / 2), Y(GB + GH / 2), Zg, {...o, r: 0.01}); // торец у берега
    box(t, GH, W, 'gate', sx * (U1 - t / 2), Y(GB + GH / 2), Zg, {...o, r: 0.01}); // торец у середины реки
    box(0.12, GH - 0.16, W - 0.16, 'stripe', sx * (U1 - 0.14), Y(GB + GH / 2), Zg, {...o, r: 0.01}); // жёлтый край (внутри торца)
    // внутри: перегородки, задняя стенка темнее, балласт
    box(L - 0.3, GH - 0.2, 0.04, 'inner', cx, Y(GB + GH / 2), Zg + W / 2 - t - 0.05, {...o, cast: false, r: 0.005});
    const ballast = [];
    for (let k = 0; k <= 4; k++) { const x = sx * (24 + k * 1.25); box(0.08, GH - 0.2, W - 0.2, 'gateD', x, Y(GB + GH / 2), Zg - 0.02, {...o, r: 0.01, cast: false}); }
    box(Math.abs(WX1 - WX0) - 0.1, 0.06, W - 0.22, 'gateD', (WX0 + WX1) / 2, Y(GB + GH * 0.55), Zg - 0.02, {...o, r: 0.01, cast: false});
    const bm = new THREE.MeshStandardMaterial({color: '#3f86c4', transparent: true, opacity: 0.85, depthWrite: false, flatShading: true, roughness: 1});
    for (let k = 0; k < 4; k++) { const x = sx * (24.6 + k * 1.25); const g = new THREE.BoxGeometry(1.1, 1, W - 0.3).translate(0, 0.5, 0); const m = new THREE.Mesh(g, bm); m.position.set(x, Y(GB + 0.1), Zg - 0.02); m.renderOrder = 7; tilt.add(m); ballast.push(m); }
    // рёбра на речной стенке и полосы на морской
    for (let x = U0 + 1; x < U1 - 0.5; x += 2.0) box(0.14, GH - 0.3, 0.16, 'gateD', sx * x, Y(GB + GH / 2), Zg + W / 2 + 0.08, {...o, r: 0.02});
    for (const y of [0.55, 1.35]) { seaStripe(sx * U0, WX0, y); seaStripe(WX1, sx * U1, y); }
    function seaStripe(a, b, y) { const lo = Math.min(a, b), hi = Math.max(a, b); box(hi - lo - 0.2, 0.12, 0.16, 'gateD', (lo + hi) / 2, Y(GB + y), Zg - W / 2 - 0.08, {...o, r: 0.02}); }
    // люки и огни на палубе
    for (let x = U0 + 2; x < U1 - 1; x += 3.4) { box(0.5, 0.08, 0.5, 'hatch', sx * x, Y(GB + GH + 0.04), Zg, {...o, r: 0.02, cast: false}); }
    for (let x = U0 + 1; x < U1; x += 5) { cyl(0.04, 0.04, 0.5, 'deck', sx * x, Y(GB + GH + 0.25), Zg - 0.45, {...o, seg: 5}); box(0.16, 0.12, 0.16, 'lamp', sx * x, Y(GB + GH + 0.55), Zg - 0.45, {...o, cast: false, r: 0.02, mat: {emissive: 1, ei: 1.6, win: true}}); }
    // ферма: шар (0,0,0) → четыре пояса к углам ворот (низ — над палубой, верх — 2.4 выше), стойки и раскосы
    const nodes = {a: [sx * (U0 + 0.4), Y(GB + GH + 0.3), Zg + 0.45], b: [sx * (U1 - 0.4), Y(GB + GH + 0.3), Zg + 0.45], c: [sx * (U0 + 0.4), Y(GB + GH + 2.6), Zg + 0.45], d: [sx * (U1 - 0.4), Y(GB + GH + 2.6), Zg + 0.45]};
    const O = [0, 0.15, 0];
    const bar = (p, q2, r = 0.13) => { const a = new THREE.Vector3(...p), b = new THREE.Vector3(...q2), d = b.clone().sub(a), len = d.length();
      const m = add(new THREE.CylinderGeometry(r, r, len, 6), 'truss', 0, 0, 0, {parent: tilt}); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; };
    for (const k of ['a', 'b', 'c', 'd']) bar(O, nodes[k], 0.2);
    const P = (f, g) => [lerp(nodes.a[0], nodes.b[0], f), lerp(Y(GB + GH + 0.3), Y(GB + GH + 2.6), g), Zg + 0.45];
    for (let i = 0; i <= 5; i++) bar(P(i / 5, 0), P(i / 5, 1), 0.1);
    for (let i = 0; i < 5; i++) bar(P(i / 5, 0), P((i + 1) / 5, 1), 0.08);
    // раскосы между верхним и нижним поясом по длине рычага
    const lerp3 = (p, q2, f) => p.map((v, i) => lerp(v, q2[i], f));
    for (const [lo, hi] of [['a', 'c'], ['b', 'd']]) for (let i = 1; i < 4; i++) { const f = i / 4; bar(lerp3(O, nodes[lo], f), lerp3(O, nodes[hi], f), 0.07); bar(lerp3(O, nodes[lo], f), lerp3(O, nodes[hi], f + 0.25), 0.06); }
    for (let i = 1; i < 4; i++) { const f = i / 4; bar(lerp3(O, nodes.a, f), lerp3(O, nodes.b, f), 0.07); bar(lerp3(O, nodes.c, f), lerp3(O, nodes.d, f), 0.07); }
    // шар и опора (стоят на месте)
    add(new THREE.SphereGeometry(0.5, 16, 12), 'ballC', sg * JX, JY, JZ, {mat: {metal: 0.15, rough: 0.5, smooth: true}});
    box(2.2, 0.62, 2.2, 'ped', sg * JX, LAND + 0.31 + 0.02, JZ, {r: 0.05});
    box(2.6, 0.08, 2.6, 'stripe', sg * JX, LAND + 0.02, JZ, {r: 0.02, cast: false});
    // рулетка 210 м вдоль ворот
    const rg = new THREE.Group(); rg.position.set(-sg * U0, Y(GB + GH + 0.5), Zg - 0.9); tilt.add(rg);
    const ym = new THREE.MeshBasicMaterial({color: '#ffd23a'});
    const rbar = new THREE.Mesh(new THREE.BoxGeometry(1, 0.16, 0.16).translate(-sg * 0.5, 0, 0), ym); rg.add(rbar);
    const rt0 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.7, 0.16), ym); rg.add(rt0); const rt1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.7, 0.16), ym); rg.add(rt1);
    // дверь дока со стороны реки
    const door = box(0.3, LAND - FLOOR + 0.1, 46.6, 'gateD', sg * 18.2, (LAND + FLOOR) / 2 - 0.05, 22.6, {r: 0.02});
    door.userData.y0 = door.position.y;
    sides.push({sg, piv, tilt, ballast, rg, rbar, rt1, door});
  }

  // ── контейнеровоз (идёт из порта в море по правой полосе)
  const ship = new THREE.Group(); scene.add(ship);
  { const sh = new THREE.Shape(); sh.moveTo(-1.6, -14); sh.lineTo(1.6, -14); sh.lineTo(1.6, 12); sh.quadraticCurveTo(1.4, 15, 0, 16.5); sh.quadraticCurveTo(-1.4, 15, -1.6, 12); sh.closePath();
    const hg = new THREE.ExtrudeGeometry(sh, {depth: 0.9, bevelEnabled: false}); hg.rotateX(Math.PI / 2); hg.translate(0, 0.7, 0); add(hg, 'hullS', 0, 0, 0, {parent: ship});
    const hg2 = new THREE.ExtrudeGeometry(sh, {depth: 0.65, bevelEnabled: false}); hg2.rotateX(Math.PI / 2); hg2.translate(0, -0.2, 0); add(hg2, 'hullR', 0, 0, 0, {parent: ship, cast: false});
    const C = ['cont1', 'cont2', 'cont3', 'cont4', 'white']; const r = rnd(11);
    for (let z = -9; z < 11; z += 1.35) for (let xi = -1; xi <= 1; xi++) { const h = 2 + Math.floor(r() * 3); box(0.95, 0.26 * h, 1.25, C[Math.floor(r() * 5)], xi * 1.0, 0.7 + 0.13 * h + 0.02, z, {parent: ship, r: 0.02}); }
    box(3.0, 1.8, 1.6, 'bridge', 0, 0.7 + 0.9, -12, {parent: ship, r: 0.04}); box(3.4, 0.12, 1.2, 'bridge', 0, 2.55, -12, {parent: ship, r: 0.02});
    box(2.6, 0.22, 0.06, 'glassDark', 0, 2.2, -11.18, {parent: ship, cast: false, r: 0.01}); cyl(0.3, 0.35, 1.2, 'red', 0, 2.4, -13.3, {parent: ship, seg: 8}); }
  ship.rotation.y = Math.PI; // нос к морю (−z)

  // ── вода: река (у города), полоса у барьера, море (поднимается), доки
  const wM = K.M('water', {water: 1, opacity: 0.8, smooth: true});
  const plane = (x0, x1, z0, z1, mt = wM, ro = 5) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, mt); m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); m.renderOrder = ro; scene.add(m); return m; };
  plane(-18, 18, 0.65, 220); plane(-18, 18, -0.8, 0.65);
  const seaM = wM.clone(); const sea = plane(-500, 500, -500, -0.8, seaM);
  const dM = wM.clone(); const docks = [plane(-22.6, -18, -0.8, 46, dM, 4), plane(18, 22.6, -0.8, 46, dM, 4)];
  const clouds = [cloud(sky, -70, 36, -200, 6, 51), cloud(sky, -10, 42, -230, 7, 52), cloud(sky, 50, 34, -190, 5.5, 53), cloud(sky, 110, 40, -220, 6.5, 54), cloud(sky, -130, 38, -210, 6, 55)];
  const cloudM = clouds[0].children[0].material, cBase = cloudM.color.clone(), cStorm = new THREE.Color('#6f7686');

  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.25 + 0.05 * i); });
    turb.forEach((h) => (h.rotation.z = -t * h.userData.w));
    const st = q.storm ?? 0; cloudM.color.copy(cBase).lerp(cStorm, st); if (cloudM.emissive) cloudM.emissive.copy(cloudM.color);
    const s = q.s ?? 0, lift = (q.lift ?? 0) * LIFT, fill = q.fill ?? 0, dw = q.dw ?? 0, door = q.door ?? 0, R = q.r ?? 0;
    for (const S of sides) {
      S.piv.rotation.y = S.sg * (Math.PI / 2) * (1 - s);
      S.tilt.rotation.x = Math.asin(lift / JZ);
      S.ballast.forEach((m, i) => (m.scale.y = Math.max(0.02, (GH * 0.55 - 0.15) * (0.08 + 0.92 * fill) * (0.96 + 0.04 * Math.sin(i * 2.3)))));
      S.rg.visible = R > 0.003; S.rbar.scale.x = Math.max(0.001, (U1 - U0) * R); S.rt1.position.x = -S.sg * (U1 - U0) * R;
      S.door.position.y = S.door.userData.y0 - (LAND - FLOOR + 0.15) * door;
    }
    const wl = FLOOR + 0.02 + (0 - FLOOR - 0.02) * dw; docks.forEach((m) => { m.position.y = wl; m.visible = dw > 0.01; });
    sea.position.y = SURGE * (q.surge ?? 0) * (0.97 + 0.03 * Math.sin(t * 1.7));
    const sp = q.ship ?? 0; ship.visible = sp > 0.001 && sp < 0.999; ship.position.set(7, 0.02 * Math.sin(t * 1.1), lerp(80, -160, sp));
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
