// @ts-nocheck
// Мир «Как башенный кран растёт сам» (05.12, Нью-Йорк, 1 ед. = 2 м). Мачта в (0,0,0) из секций 3 ед. (6 м), основание B.
// Слева (−x) строится дом 12 × 12, справа сзади — готовый небоскрёб N с краном на крыше и грузовым лифтом.
// q: n (целых секций), c (0..1 подъём головы на секцию), r (0..c — домкрат втянут), lv (непрерывный уровень: n+c, перекрывает n/c/r),
// yaw (градусы, стрела вдоль −x при 0), trol (вылет тележки), rope (длина каната до верха груза), ld (0/1 груз-секция висит),
// ins (0..1 задвинуть секцию в щель), bolt (0..1 болты), fl (этажи дома, 2 ед.), ties (0..1 распорки),
// d1 (0..1 разборка крана на крыше N), m2/d2 (кран поменьше: появился/разобран), m3/d3 (ещё меньший), lift (0..1 высота кабины лифта N, −1 = сама ездит).
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeKit, hills, rnd, sm, lerp} from '../kit';

export const NEAR = 1;
const B = 0.6, SH = 3, MW = 0.5; // основание мачты, высота секции, полуширина мачты
const BX0 = -16, BX1 = -4, BZ0 = -6, BZ1 = 6, BXC = -10, FH = 2; // дом
const NX = 30, NZ = -20, NHt = 56; // небоскрёб N
const TIES = [12.6, 24.6, 34.6];
const mt = (n) => B + SH * n;
export const T = {
  mast: [0.5, 16, 0.5], sec: [0.5, mt(5) + 1.5, 0.5], cage: [0.9, mt(10) - 1.5, 0.9], jack: [0, mt(10) - 2.4, 0.82], head: [0, mt(10) + 3, 0],
  load: [8, mt(10) - 8, 0.5], gap: [0.5, mt(10) + 1.5, 0.5], house: [BX1, 20, BZ1], tie: [-2.2, TIES[1], 1.5], newsec: [3.5, mt(10) + 1.5, 0.5], bolt: [0.55, mt(10), 0.55], roofC: [NX, NHt + 4, NZ],
  mini2: [NX - 3, NHt + 2.5, NZ + 3], mini3: [NX + 3.5, NHt + 1.2, NZ + 3.5], hoist: [NX - 3, 24, NZ + 6.4], jib: [-14, mt(10) + 1.4, 0],
};
const H10 = mt(10);
export const CAMS = {
  hook: {pos: [16, H10 - 6, 26], look: [-3, H10 - 2, 0], fov: 40},
  mast: {pos: [12, 14, 24], look: [-1, 17, 0], fov: 40},
  house: {pos: [22, 22, 40], look: [-6, 20, 0], fov: 40},
  cage: {pos: [5.5, H10 + 0.5, 7.5], look: [0, H10 - 1.2, 0], fov: 40},
  loadup: {pos: [16, H10 - 5, 19], look: [5, H10 - 6, 0], fov: 40},
  climb: {pos: [6.5, H10 + 1.0, 8.5], look: [0, H10 + 0.8, 0.5], fov: 40},
  city: {pos: [22, H10 + 8, 30], look: [-2, H10 - 3, 0], fov: 40},
  slot: {pos: [8, H10 + 2.5, 8], look: [1.5, H10 + 1.2, 0], fov: 40},
  bolt: {pos: [4.5, H10 + 1.6, 5.5], look: [0, H10 + 0.6, 0], fov: 40},
  wide: {pos: [34, 30, 60], look: [-4, 24, 0], fov: 40},
  ties: {pos: [9, 26, 16], look: [-2, 24, 0], fov: 40},
  down: {pos: [30, 34, 54], look: [-4, 30, 0], fov: 40},
  roof: {pos: [NX + 10, NHt + 9, NZ + 22], look: [NX, NHt + 2.5, NZ], fov: 40},
  hoist: {pos: [NX + 24, NHt - 4, NZ + 52], look: [NX - 4, NHt - 22, NZ + 2], fov: 40},
  end: {pos: [36, 44, 112], look: [10, 30, -8], fov: 40},
  cover: {pos: [14, H10 - 2, 24], look: [-3, H10 - 1, 0], fov: 40},
};

// брусок между двумя точками (в общий список геометрий)
const barG = (a, b, t) => { const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), L = A.distanceTo(Bv); const g = new THREE.BoxGeometry(t, t, L);
  const m = new THREE.Matrix4().lookAt(Bv, A, Math.abs(Bv.y - A.y) > L * 0.98 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0));
  g.applyMatrix4(m); g.translate((A.x + Bv.x) / 2, (A.y + Bv.y) / 2, (A.z + Bv.z) / 2); return g; };
// секция мачты: 4 стойки, связи и раскосы на каждой грани; низ в y=0
function secGeo(w = MW, h = SH, t = 0.1) {
  const G = []; const C = [[-w, -w], [w, -w], [w, w], [-w, w]];
  for (const [x, z] of C) G.push(barG([x, 0.02, z], [x, h - 0.02, z], t * 1.4));
  for (let i = 0; i < 4; i++) { const [x0, z0] = C[i], [x1, z1] = C[(i + 1) % 4];
    G.push(barG([x0, 0.08, z0], [x1, 0.08, z1], t)); G.push(barG([x0, h / 2, z0], [x1, h / 2, z1], t * 0.8));
    G.push(barG([x0, 0.08, z0], [x1, h / 2, z1], t * 0.8)); G.push(barG([x1, h / 2, z1], [x0, h - 0.08, z0], t * 0.8)); }
  return mergeGeometries(G.map((g) => g.toNonIndexed()));
}

export function build(scene, sky) {
  const K = makeKit(scene, {yellow: '#f0b42c', yellowD: '#c98a22', hydro: '#c9553a', chrome: '#dfe3e8', slab: '#cdc7bc', core: '#b9b3a8', site: '#9a8468',
    fence: '#3f6f9a', cont: '#d0603e', cont2: '#3f7fb0', quayD: '#8d867c', taxi: '#f2c230', tank: '#8a5e3a', bolt: '#e84a2a', lineY: '#f3d34a', cw: '#a9a49a'});
  const {add, box, cyl, tree, cloud} = K;
  if (scene.fog) { scene.fog.near = 120; scene.fog.far = 380; }

  // ── земля: асфальт, тротуары, стройплощадка, разметка
  { const g = new THREE.PlaneGeometry(420, 420); g.rotateX(-Math.PI / 2); add(g, 'asphalt', 0, 0, 0, {cast: false}); }
  box(34, 0.3, 26, 'site', -6, 0.15, 1, {r: 0.02, cast: false});
  box(220, 0.24, 3, 'concrete', 0, 0.12, 17, {r: 0.02, cast: false}); box(220, 0.24, 3, 'concrete', 0, 0.12, 29, {r: 0.02, cast: false});
  for (let x = -100; x < 100; x += 6) box(3, 0.04, 0.25, 'lineY', x, 0.02, 23, {cast: false});
  hills(K, 'hillFar', -230, -300, (x, z) => 3 + 10 * sm((-z - 230) / 50) * (0.55 + 0.45 * Math.sin(x * 0.03 + 2.5)), 10);
  // забор площадки
  for (let x = -22; x <= 10; x += 2) box(1.96, 1.2, 0.08, 'fence', x + 1, 0.9, 14, {r: 0.01, cast: false});
  // фундамент мачты
  box(4, 0.6, 4, 'concrete', 0, 0.3 + 0.01, 0, {r: 0.03});
  // бытовки, штабель секций, арматура
  box(5, 2.4, 2.2, 'cont', 6, 1.5, -6, {r: 0.04}); box(5, 2.4, 2.2, 'cont2', 6, 3.92, -6, {r: 0.04});
  for (const x of [7.2, 8.6]) box(1.0, 0.3, 3, 'yellowD', x, 0.45, 7, {r: 0.02});
  const secG = secGeo();
  for (const [x, z] of [[-2.2, 9], [2.2, 9]]) add(secG, 'yellow', x, 0.32, z, {});
  for (let i = 0; i < 6; i++) box(0.12, 0.12, 6, 'hydro', 9.6 + i * 0.16, 0.38, 2, {cast: false});

  // ── мачта: 18 секций, видимы первые n
  const secs = []; for (let k = 0; k < 18; k++) secs.push(add(secG, 'yellow', 0, mt(k), 0, {}));

  // ── голова (поворотная часть) + обойма под ней
  const head = new THREE.Group(); scene.add(head);
  const top = new THREE.Group(); head.add(top); // крутится
  cyl(0.8, 0.8, 0.3, 'yellowD', 0, 0.16, 0, {parent: head, seg: 16});
  box(2.0, 0.35, 2.0, 'yellow', 0, 0.5, 0, {parent: top, r: 0.03});
  // кабина
  box(1.0, 1.0, 1.0, 'white', -0.9, 1.2, 1.3, {parent: top, r: 0.06}); box(1.04, 0.55, 0.7, 'glassDark', -0.9, 1.35, 1.32, {parent: top, r: 0.04});
  // оголовок (пирамида) и стрелы
  const AP = [0, 6.2, 0];
  { const G = []; for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [0.6, 0.6], [-0.6, 0.6]]) G.push(barG([x, 0.7, z], AP, 0.16).toNonIndexed());
    for (let y = 2.0; y < 5.5; y += 1.6) { const w = 0.6 * (1 - (y - 0.7) / 5.5); for (const [a, b] of [[[-w, y, -w], [w, y, -w]], [[w, y, -w], [w, y, w]], [[w, y, w], [-w, y, w]], [[-w, y, w], [-w, y, -w]]]) G.push(barG(a, b, 0.09).toNonIndexed()); }
    add(mergeGeometries(G), 'yellow', 0, 0, 0, {parent: top}); }
  const JL = 26, CL = 9.5;
  { const G = []; const y0 = 0.75, y1 = 2.0, zw = 0.5; const xs = []; for (let x = -0.6; x >= -JL - 0.01; x -= 1.3) xs.push(x);
    G.push(barG([-0.6, y0, -zw], [-JL, y0, -zw], 0.13), barG([-0.6, y0, zw], [-JL, y0, zw], 0.13), barG([-0.6, y1, 0], [-JL, y0 + 0.35, 0], 0.13));
    xs.forEach((x, i) => { const yt = lerp(y1, y0 + 0.35, (-0.6 - x) / (JL - 0.6)); G.push(barG([x, y0, -zw], [x, y0, zw], 0.08));
      if (i < xs.length - 1) { const x2 = xs[i + 1], yt2 = lerp(y1, y0 + 0.35, (-0.6 - x2) / (JL - 0.6)); G.push(barG([x, y0, -zw], [x2, yt2, 0], 0.08), barG([x, y0, zw], [x2, yt2, 0], 0.08)); } });
    add(mergeGeometries(G.map((g) => g.toNonIndexed())), 'yellow', 0, 0, 0, {parent: top}); }
  // контрстрела: настил, лебёдка, противовесы
  box(CL, 0.22, 1.2, 'yellowD', CL / 2 + 0.6, 0.8, 0, {parent: top, r: 0.02});
  box(1.6, 0.9, 1.0, 'casing', 4, 1.36, 0, {parent: top, r: 0.05}); cyl(0.35, 0.35, 1.1, 'dark', 4, 1.4, 0, {parent: top, seg: 12, rot: [Math.PI / 2, 0, 0]});
  for (let i = 0; i < 4; i++) box(0.5, 2.0, 1.4, 'cw', CL - 1.4 + i * 0.55, 0.2, 0, {parent: top, r: 0.03});
  // растяжки от вершины
  { const G = [barG(AP, [-JL * 0.62, 1.55, 0], 0.07), barG(AP, [-JL * 0.3, 1.8, 0], 0.07), barG(AP, [CL + 0.4, 0.92, 0], 0.08)]; add(mergeGeometries(G.map((g) => g.toNonIndexed())), 'dark', 0, 0, 0, {parent: top, cast: false}); }
  // красные огни: вершина и конец стрелы
  add(new THREE.SphereGeometry(0.18, 10, 8), 'red', AP[0], AP[1] + 0.15, 0, {parent: top, mat: {emissive: true, ei: 0.9}});
  add(new THREE.SphereGeometry(0.16, 10, 8), 'red', -JL, 1.25, 0, {parent: top, mat: {emissive: true, ei: 0.9}});
  // тележка, канат, крюк
  const trolley = box(1.1, 0.35, 1.2, 'casing', 0, 0.5, 0, {parent: top, r: 0.03});
  const rope = box(0.08, 1, 0.08, 'dark', 0, 0, 0, {parent: top, cast: false}); rope.geometry.translate(0, -0.5, 0);
  const hookB = box(0.55, 0.5, 0.4, 'yellowD', 0, 0, 0, {parent: top, r: 0.05});
  // обойма: стойки и связи (грань +x открыта в зоне щели), цилиндр
  const CW = 0.88;
  { const G = []; const C = [[-CW, -CW], [CW, -CW], [CW, CW], [-CW, CW]]; for (const [x, z] of C) G.push(barG([x, -4.3, z], [x, -0.05, z], 0.16));
    for (let i = 0; i < 4; i++) { const [x0, z0] = C[i], [x1, z1] = C[(i + 1) % 4]; const front = x0 > 0 && x1 > 0;
      G.push(barG([x0, -4.2, z0], [x1, -4.2, z1], 0.14));
      if (!front) { G.push(barG([x0, -2.1, z0], [x1, -2.1, z1], 0.12), barG([x0, -0.2, z0], [x1, -0.2, z1], 0.12), barG([x0, -4.2, z0], [x1, -2.1, z1], 0.09), barG([x1, -2.1, z1], [x0, -0.2, z0], 0.09)); } }
    // площадки обоймы
    add(mergeGeometries(G.map((g) => g.toNonIndexed())), 'hydro', 0, 0, 0, {parent: head}); }
  box(2.4, 0.08, 0.5, 'dark', 0, -4.05, -1.15, {parent: head, r: 0.01}); box(0.5, 0.08, 2.4, 'dark', -1.15, -4.05, 0, {parent: head, r: 0.01});
  const barrel = cyl(0.13, 0.13, 2.6, 'hydro', 0, -1.9, 0.69, {parent: head, seg: 10});
  const rod = cyl(0.06, 0.06, 1, 'chrome', 0, 0, 0, {seg: 8}); rod.geometry.translate(0, -0.5, 0);
  const foot = box(0.5, 0.2, 0.34, 'dark', 0, 0, 0, {r: 0.02});
  
  // ── груз: новая секция
  const load = add(secG, 'yellow', 0, 0, 0, {});
  const waiting = add(secG, 'yellow', 8, 0.32, 0, {}); // та же секция ждёт на земле (подменяется грузом в момент зацепа)
  const bolts = []; for (const [x, z] of [[-MW, -MW], [MW, -MW], [MW, MW], [-MW, MW]]) for (const dy of [-0.12, 0.12]) bolts.push(add(new THREE.SphereGeometry(0.09, 8, 6), 'bolt', x * 1.18, 0, z * 1.18, {cast: false, mat: {emissive: true, ei: 0.5}}));
  bolts.forEach((m, i) => { m.userData.dy = i % 2 ? 0.12 : -0.12; });

  // ── дом: этажи, колонны, ядро, фасад со стеклом
  const winTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#d9d4ca'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#5f7f9f';
    for (let x = 3; x < 64; x += 16) g.fillRect(x, 6, 12, 44); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })();
  const facM = new THREE.MeshStandardMaterial({color: '#ffffff', map: winTex, roughness: 0.8, flatShading: true});
  const FL = []; const W = BX1 - BX0, D = BZ1 - BZ0;
  const colG = (() => { const G = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { if ((i === 1 || i === 2) && (j === 1 || j === 2)) continue; const g = new THREE.BoxGeometry(0.4, 1, 0.4); g.translate(BX0 + 0.6 + i * (W - 1.2) / 3, 0.5, BZ0 + 0.6 + j * (D - 1.2) / 3); G.push(g); } return mergeGeometries(G); })();
  for (let k = 1; k <= 21; k++) {
    const y0 = FH * (k - 1) + 0.3;
    const cols = add(colG, 'concrete', 0, y0, 0, {}); cols.scale.y = FH - 0.3;
    const slab = box(W + 0.4, 0.3, D + 0.4, 'slab', BXC, y0 + FH - 0.15, 0, {r: 0.02});
    const g = new THREE.BoxGeometry(W - 0.1, FH - 0.4, D - 0.1); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const f = Math.floor(i / 4); const sx = f < 2 ? D : W; uv.setXY(i, uv.getX(i) * sx / 4, uv.getY(i)); }
    g.translate(0, (FH - 0.4) / 2, 0); const fac = new THREE.Mesh(g, facM); fac.position.set(BXC, y0 + 0.05, 0); fac.receiveShadow = true; fac.castShadow = true; scene.add(fac);
    FL.push({cols, slab, fac, y0});
  }
  const core = box(4, 1, 4, 'core', BXC - 1, 0, 0, {r: 0.03}); core.geometry.translate(0, 0.5, 0);
  const roofBox = box(5, 2, 4, 'casing', BXC + 2, 0, -2, {r: 0.04});
  // распорки мачта → дом
  const ties = TIES.map((y) => { const g = new THREE.Group(); g.position.set(0, y, 0); scene.add(g);
    const G = [barG([-MW - 0.15, 0, -0.75], [BX1 + 0.05, 0, -1.8], 0.22), barG([-MW - 0.15, 0, 0.75], [BX1 + 0.05, 0, 1.8], 0.22), barG([-MW - 0.15, 0, -0.75], [BX1 + 0.05, 0, 1.8], 0.16)];
    add(mergeGeometries(G.map((q) => q.toNonIndexed())), 'hydro', 0, 0, 0, {parent: g}); box(1.5, 0.4, 1.5, 'hydro', 0, 0, 0, {parent: g, r: 0.02}); return g; });

  // ── небоскрёб N (готовый), грузовой лифт на фасаде, краны на крыше
  const nM = new THREE.MeshStandardMaterial({color: '#c6cfd8', map: winTex, roughness: 0.7, flatShading: true});
  { const g = new THREE.BoxGeometry(12, NHt, 12); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * NHt / 2.5); g.translate(NX, NHt / 2, NZ); const m = new THREE.Mesh(g, nM); m.receiveShadow = true; scene.add(m); }
  box(12.6, 0.5, 12.6, 'quayD', NX, NHt + 0.25, NZ, {r: 0.03});
  cyl(1.0, 1.0, 1.6, 'tank', NX + 4, NHt + 1.5, NZ - 4, {seg: 10}); add(new THREE.ConeGeometry(1.1, 0.7, 10), 'tank', NX + 4, NHt + 2.65, NZ - 4, {});
  for (const a of [0, 2.1, 4.2]) cyl(0.06, 0.06, 0.9, 'dark', NX + 4 + 0.8 * Math.cos(a), NHt + 0.7, NZ - 4 + 0.8 * Math.sin(a), {seg: 6});
  // мачта лифта и кабина
  const HXo = NX - 3, HZo = NZ + 6.55;
  { const G = []; for (const dx of [-0.35, 0.35]) G.push(barG([HXo + dx, 0.05, HZo + 0.35], [HXo + dx, NHt + 0.5, HZo + 0.35], 0.12)); for (let y = 1; y < NHt; y += 2) G.push(barG([HXo - 0.35, y, HZo + 0.35], [HXo + 0.35, y + 2, HZo + 0.35], 0.07));
    add(mergeGeometries(G.map((g) => g.toNonIndexed())), 'yellowD', 0, 0, 0, {cast: false}); }
  const cab = new THREE.Group(); scene.add(cab); box(1.4, 1.6, 1.2, 'yellow', 0, 0.8, 0, {parent: cab, r: 0.05}); box(1.0, 0.7, 0.05, 'glassDark', 0, 1.1, 0.62, {parent: cab});
  // кран на крыше N (крупный), «поменьше», «ещё меньший»: мачта + стрела; разбор — стрела укорачивается, мачта уходит вниз
  const mini = (x, z, s, jl, ry) => { const g = new THREE.Group(); g.position.set(x, NHt + 0.5, z); g.scale.setScalar(s); g.rotation.y = ry; scene.add(g);
    const m = new THREE.Group(); g.add(m); const ms = [0, 1, 2].map((k) => add(secG, 'yellow', 0, k * SH, 0, {parent: m}));
    const hd = new THREE.Group(); hd.position.y = 3 * SH; m.add(hd); box(1.6, 0.35, 1.6, 'yellow', 0, 0.2, 0, {parent: hd, r: 0.03}); box(0.9, 0.8, 0.9, 'white', -0.7, 0.8, 0.9, {parent: hd, r: 0.05});
    const jib = new THREE.Group(); hd.add(jib); const G = [barG([0, 0.5, -0.4], [-jl, 0.5, -0.4], 0.12), barG([0, 0.5, 0.4], [-jl, 0.5, 0.4], 0.12), barG([0, 1.6, 0], [-jl, 0.85, 0], 0.12)];
    for (let xx = 0; xx > -jl + 0.5; xx -= 1.4) G.push(barG([xx, 0.5, -0.4], [xx - 0.7, lerp(1.6, 0.85, (0.7 - xx) / jl), 0], 0.08), barG([xx, 0.5, 0.4], [xx - 0.7, lerp(1.6, 0.85, (0.7 - xx) / jl), 0], 0.08));
    add(mergeGeometries(G.map((q) => q.toNonIndexed())), 'yellow', 0, 0, 0, {parent: jib}); box(jl * 0.3, 0.3, 1.0, 'cw', jl * 0.15 + 0.6, 0.4, 0, {parent: hd, r: 0.02});
    return {g, m, hd, jib, ms}; };
  const R1 = mini(NX + 1, NZ - 1, 0.75, 14, -0.6), R2 = mini(NX - 3, NZ + 3, 0.38, 9, 0.9), R3 = mini(NX + 3.5, NZ + 3.5, 0.2, 7, 2.2);
  const dis = (C, d, appear = 1) => { const a = sm(appear), u = sm(d * 2), v = sm(d * 2 - 1); C.g.visible = a > 0.01 && v < 0.99;
    C.jib.scale.x = Math.max(0.02, 1 - u); C.m.position.y = -3 * SH * v * a - 3 * SH * (1 - a); C.ms.forEach((s, k) => { s.visible = s.position.y + C.m.position.y > -0.2; }); };

  // ── город: кварталы Манхэттена с окнами, баки на крышах, шпиль вдали
  const r1 = rnd(7);
  const bmats = ['#c9a487', '#a9aab4', '#d8cdbb', '#8f7f78', '#b9b1a4'].map((col) => new THREE.MeshStandardMaterial({color: col, map: winTex, roughness: 1, flatShading: true}));
  const bld = (x, z, w, d, h, k) => { const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const f = Math.floor(i / 4); const sx = f < 2 ? d : w; uv.setXY(i, uv.getX(i) * sx / 5, uv.getY(i) * h / 3); } g.translate(x, h / 2, z);
    const m = new THREE.Mesh(g, bmats[k % 5]); m.receiveShadow = true; scene.add(m); box(w + 0.3, 0.3, d + 0.3, 'quayD', x, h + 0.15, z, {r: 0.02, cast: false}); return m; };
  for (let i = 0, n = 0; i < 500 && n < 70; i++) {
    const x = lerp(-120, 120, r1()), z = lerp(-26, -170, r1()); if (x > -24 && x < 16 && z > -40) continue; if (Math.abs(x - NX) < 10 && Math.abs(z - NZ) < 10) continue;
    const h = 6 + r1() * 22 + (z < -70 ? r1() * 30 : 0), w = 6 + r1() * 6, d = 6 + r1() * 6; bld(x, z, w, d, h, n);
    if (h > 20 && r1() < 0.6) bld(x, z, w * 0.6, d * 0.6, h + 6 + r1() * 10, n + 2);
    if (r1() < 0.45) { cyl(0.8, 0.8, 1.4, 'tank', x + w * 0.2, h + 1.0, z, {seg: 8, cast: false}); add(new THREE.ConeGeometry(0.9, 0.6, 8), 'tank', x + w * 0.2, h + 2.0, z, {cast: false}); }
    n++; }
  // квартал перед площадкой (через улицу) — низкие, чтобы не закрывать
  for (let i = 0; i < 10; i++) { const x = -60 + i * 13 + r1() * 3; bld(x, 40 + r1() * 4, 9, 7, 4 + r1() * 5, i); }
  // кварталы по бокам
  for (let i = 0; i < 6; i++) { bld(-34 - i * 12, -4 + r1() * 8, 9, 10, 8 + r1() * 14, i + 1); bld(22 + i * 12, 4 + r1() * 6, 9, 9, 7 + r1() * 12, i + 3); }
  bld(-46, -150, 12, 12, 70, 2); bld(-46, -150, 8, 8, 84, 2); bld(-46, -150, 4, 4, 96, 2); add(new THREE.ConeGeometry(1.4, 12, 4), 'stone', -46, 102, -150, {rot: [0, Math.PI / 4, 0], cast: false});
  for (const x of [-22, -12, 12, 20, 30, 40]) tree(x, 0.24, 17.6, 1.0, 1.0, Math.round(x * 3 + 500));
  // такси на улице
  const cars = []; for (let i = 0; i < 6; i++) { const c = new THREE.Group(); scene.add(c); box(2.0, 0.75, 0.95, i % 3 === 1 ? 'carBody' : 'taxi', 0, 0.55, 0, {parent: c, r: 0.12}); box(1.1, 0.5, 0.85, 'glassDark', -0.1, 1.05, 0, {parent: c, r: 0.1}); cars.push(c); }
  const clouds = [cloud(sky, -40, 70, -160, 6, 51), cloud(sky, 30, 80, -180, 7, 52), cloud(sky, 80, 62, -140, 5, 53), cloud(sky, -90, 75, -170, 5.5, 54)];

  const animate = (q) => {
    const t = q.t ?? 0;
    let n = q.n ?? 10, c = q.c ?? 0, r = q.r ?? 0; if (q.lv != null) { n = Math.floor(q.lv + 1e-6); c = q.lv - n; r = c; }
    const MT = mt(n), HY = MT + SH * c;
    secs.forEach((s, k) => { s.visible = k < n; });
    head.position.set(0, HY, 0); top.rotation.y = (q.yaw ?? 0) * Math.PI / 180;
    // домкрат: шток от низа цилиндра вниз к упору на мачте
    const L = 0.6 + SH * (c - r), bb = HY - 3.2; rod.position.set(0, bb, 0.69); rod.scale.y = L; foot.position.set(0, bb - L, 0.69);
    // тележка и груз
    const tr = q.trol ?? 10; trolley.position.set(-tr, 0.5, 0);
    const ld = q.ld ?? 0, ins = sm(q.ins ?? 0), rp = (q.rope ?? 4) - (q.hk ?? 0);
    waiting.visible = ld <= 0.5 && (q.used ?? 0) < 0.5;
    const a = top.rotation.y, wx = -tr * Math.cos(a), wz = tr * Math.sin(a); // мир-координаты точки под тележкой
    const hangTop = HY + 0.3 - rp; // верх груза
    let hookY = hangTop + 0.25;
    if (ld > 0.5) {
      const hx = wx, hz = wz, hy = hangTop - SH;
      load.position.set(lerp(hx, 0, ins), lerp(hy, MT, ins), lerp(hz, 0, ins)); load.visible = true;
      hookY = lerp(hangTop + 0.25, HY - 0.6, sm((q.ins ?? 0) * 3));
    } else load.visible = false;
    hookB.position.set(-tr, hookY - HY, 0); rope.position.set(-tr, 0.35, 0); rope.scale.y = Math.max(0.05, HY + 0.35 - hookY - 0.25);
    const bt = q.bolt ?? 0; bolts.forEach((m, i) => { m.visible = bt > (i % 8) / 8 && bt < 1.5; const s = sm((bt - (i % 8) / 8) * 6); m.scale.setScalar(Math.max(0.01, s)); m.position.y = MT + m.userData.dy; });
    // дом
    const fl = q.fl ?? 10;
    FL.forEach((f, i) => { const k = i + 1, u = Math.min(1, Math.max(0, fl - (k - 1)));
      f.cols.visible = u > 0.01; f.cols.scale.y = Math.max(0.01, u) * (FH - 0.3); f.slab.visible = u > 0.98;
      const fv = Math.min(1, Math.max(0, fl - (k + 1.5))); f.fac.visible = fv > 0.01; f.fac.scale.y = Math.max(0.01, fv); });
    core.scale.y = Math.min(FH * 21 + 1.2, FH * fl + 1.2); roofBox.position.y = FH * 21 + 0.3; roofBox.visible = fl > 20.98;
    const tv = q.ties ?? 0; ties.forEach((g, i) => { const y = TIES[i]; const ok = fl * FH > y + 1.5 && MT > y + 1.5; const s = sm(tv * 3 - i * 0.9); g.visible = ok && s > 0.01; g.scale.set(Math.max(0.01, s), 1, 1); });
    // N: лифт и краны на крыше
    const lf = q.lift ?? -1; const ly = lf < 0 ? 0.3 + (NHt - 3) * (0.5 - 0.5 * Math.cos(t * 0.12)) : 0.3 + (NHt - 1.2) * lf; cab.position.set(HXo, ly, HZo + 0.95);
    dis(R1, q.d1 ?? 0, 1); dis(R2, q.d2 ?? 0, q.m2 ?? 0); dis(R3, q.d3 ?? 0, q.m3 ?? 0);
    R1.hd.rotation.y = 0.3 * Math.sin(t * 0.2); R2.hd.rotation.y = -0.4 + 0.3 * Math.sin(t * 0.3);
    cars.forEach((cg, i) => { const dir = i % 2 ? -1 : 1, u = ((t * 0.02 + i * 0.17) % 1 + 1) % 1; cg.position.set(dir > 0 ? lerp(-100, 100, u) : lerp(100, -100, u), 0, dir > 0 ? 21 : 25); cg.rotation.y = dir > 0 ? 0 : Math.PI; });
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.4 + 0.1 * i); });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
