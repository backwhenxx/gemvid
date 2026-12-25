// @ts-nocheck
// Мир «Золото в телефонах» (25.12, «Минута знаний!», Ф1 «цифра из ничего»). Все места — в одном начале координат, переключение q.loc только на cont:false:
//  0 карьер: ящик телефонов и ящик руды, башня монет (1 монета = 5 г) · 1 стол с выдвижным ящиком, телефон-герой · 2 макро: позолота против волоса · 3 макро: медь/серебро/золото
//  4 цех: ковш с жидкой медью в разрезе (x=-20) и ванна электролиза (x=0) · 5 Япония: гора телефонов → поле медалей · 6 свалка: сетка 10×10
// q: pour, coins 0..60, one 0..1, rings 0..1 | dr (ящик), up (телефон поднялся), ex (разобран), off (экран ушёл), yaw, crumb | film, hair | rot, zap
//    feed, mix, lvl | dip, hot, cur, an, gold | turn (гора → медали 0..1), hero | grid 0..1
import * as THREE from 'three';
import {makeKit, hills, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 1;
export const SKYFOLLOW = true;
export const T = {
  phones: [-1.4, 5.0, 1.0], ore: [2.6, 4.0, 1.2], tower: [-4.85, 6.4, 1.6], one: [5.75, 2.5, 1.5],
  board: [0.5, 8.3, 0.1], pads: [0.55, 7.35, 0.25], crumb: [1.9, 0.07, 2.62], match: [3.1, 0.12, 2.65],
  film: [-2.4, 1.32, 1.6], hair: [2.9, 2.6, 1.62], cu: [-3.4, 0.9, 2.4], ag: [0, 0.9, 2.4], au: [3.4, 0.9, 2.4],
  bath: [-21, 2.6, 0.2], boards: [-19.4, 8.2, 0.4], anode: [-2.3, 4.2, 1.0], cath: [2.3, 4.2, 1.0], slime: [-2.0, 0.75, 1.2],
  pile: [0, 7, 0], medals: [0, 0.6, 14], good: [-3.6, 0.6, 5.6], bad: [2.5, 0.6, 1], dump: [0, 7, -16], drawer: [0, -1.6, 9],
};
export const CAMS = {
  hook0: {pos: [3.2, 10.6, 14.6], look: [-2.3, 3.5, 0], fov: 40}, hook1: {pos: [0.6, 9.4, 22], look: [-2.2, 3.4, 0], fov: 40},
  both: {pos: [3.4, 7.2, 31.5], look: [0.8, 1.6, 0], fov: 40}, both2: {pos: [1.6, 7.6, 28], look: [0.5, 2.5, 0], fov: 40},
  ten0: {pos: [-9, 13, 19], look: [-1.6, 3.4, 0], fov: 40}, ten1: {pos: [-3, 12, 23], look: [-1.8, 3.2, 0.5], fov: 40}, ringC: {pos: [0.4, 14, 23], look: [0, -1.4, 7.6], fov: 40},
  ph0: {pos: [3.4, 9.4, 21], look: [0, 5.2, 0], fov: 40}, ph1: {pos: [4.6, 9.2, 20], look: [0.2, 5.9, 0], fov: 40}, pad: {pos: [2.6, 9.4, 7.4], look: [0.5, 7.35, 0.2], fov: 40},
  cr0: {pos: [3.6, 3.2, 9.4], look: [2.3, -0.2, 2.6], fov: 40}, cr1: {pos: [2.7, 1.5, 5.9], look: [2.1, -0.1, 2.6], fov: 40},
  dr0: {pos: [5, 13, 27], look: [0, -0.6, 6], fov: 40}, dr1: {pos: [2.4, 12.5, 18.5], look: [0, -2.2, 8], fov: 40}, dr2: {pos: [3.6, 10.6, 22], look: [0, 2.0, 7], fov: 40}, dr3: {pos: [0.6, 11.0, 15.5], look: [0, -3, 8.2], fov: 40},
  mac0: {pos: [3.4, 5.6, 21], look: [0.6, 0.6, 0], fov: 40}, mac1: {pos: [1.6, 4.2, 15.8], look: [0.5, 0.6, 0.6], fov: 40},
  ox0: {pos: [3.4, 9.5, 17.5], look: [0, -0.4, 0.4], fov: 40}, ox1: {pos: [6.2, 6.6, 13], look: [1.9, -0.2, 0.8], fov: 40},
  fur0: {pos: [-14.5, 11.5, 22], look: [-20, 3.8, 0], fov: 40}, fur1: {pos: [-17, 7.2, 17], look: [-20, 3.0, 0], fov: 40}, fur2: {pos: [-18.6, 5.8, 15.6], look: [-20, 2.6, 0], fov: 40},
  tan0: {pos: [4.6, 8.8, 30], look: [0, 4.0, 0], fov: 40}, tan1: {pos: [2.6, 6.6, 21], look: [0, 3.0, 0], fov: 40}, tan2: {pos: [0.6, 4.6, 16.5], look: [-0.4, 1.8, 0], fov: 40},
  jp0: {pos: [9, 9, 44], look: [0, 5.0, -4], fov: 40}, jp1: {pos: [3, 8, 42], look: [0, 4.4, -2], fov: 40}, jp2: {pos: [-1.4, 7, 41], look: [0, 3.6, 0], fov: 40},
  gr0: {pos: [0.5, 23.5, 17], look: [0, 0, 0.8], fov: 40}, gr1: {pos: [1.5, 17, 24], look: [0, 0.6, -2], fov: 40}, gr2: {pos: [3, 9, 27], look: [0, 3.2, -8], fov: 40},
  cover: {pos: [0.2, 8.6, 29], look: [0, 3.4, 0], fov: 40},
};
export const ORBITS = {
  mid: {c: [0, 6.4, 0], r: [23, 20], h: [5, 3], a: [-52, 34], fov: 40},
  tower: {c: [-1.4, 3.4, 0.4], r: [27, 25], h: [10, 5], a: [-58, 14], fov: 40},
};
const G = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
const PC = ['#2f3644', '#e9e4da', '#3f8f96', '#c8483a', '#4b5470', '#d9b04a', '#77839a', '#262b36'];
const GOLD = '#f2bd2e';

// куча телефонов одной сеткой: корпуса + экраны (матрица — place(i, D))
function heap(K, parent, n, place, s = 1) {
  const bg = K.rbox(0.62 * s, 1.24 * s, 0.13 * s, 0.05 * s), sg = new THREE.BoxGeometry(0.5 * s, 0.86 * s, 0.05 * s); sg.translate(0, 0.08 * s, 0.065 * s);
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({color: c, roughness: 0.75, flatShading: true, ...o});
  const b = new THREE.InstancedMesh(bg, std('#ffffff'), n), sc = new THREE.InstancedMesh(sg, std('#ffffff'), n), D = new THREE.Object3D(), C = new THREE.Color();
  for (let i = 0; i < n; i++) { D.scale.setScalar(1); place(i, D); D.updateMatrix(); b.setMatrixAt(i, D.matrix); sc.setMatrixAt(i, D.matrix); const c = PC[Math.floor(hash3(i, 3, 7) * PC.length)]; b.setColorAt(i, C.set(c)); sc.setColorAt(i, C.set(i % 3 ? '#8fb9d8' : '#5f7f9f')); }
  [b, sc].forEach((m) => { m.castShadow = m === b; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); });
  return {b, sc, D, move(fn) { for (let i = 0; i < n; i++) { D.scale.setScalar(1); fn(i, D); D.updateMatrix(); b.setMatrixAt(i, D.matrix); sc.setMatrixAt(i, D.matrix); } b.instanceMatrix.needsUpdate = sc.instanceMatrix.needsUpdate = true; }};
}

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 70; scene.fog.far = 330; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -34; c.right = 34; c.top = 34; c.bottom = -34; c.near = -40; c.far = 130; c.updateProjectionMatrix(); o.shadow.mapSize.set(4096, 4096); } });
  const pal = {gold: GOLD, goldD: '#d99a1c', sandG: '#e3bd86', terr: '#d8a468', terr2: '#c98f58', plank: '#c08a56', plank2: '#a87446', ore: '#b9997a', truck: '#f2b22c', tyreD: '#33363f',
    pcb: '#2f8f62', pcbL: '#48a878', chip: '#2b303b', chip2: '#4a5160', cop: '#d9793f', copL: '#e8925a', scr: '#1f2a3c', scrL: '#6fa9cf', batt: '#d9dde2', battD: '#3a4356', body: '#e9e4da', rim: '#98a3ae', nick: '#c9ced3', hairC: '#6b4430', hairL: '#a26e4c', silver: '#dfe4ea',
    desk: '#b67a4a', deskD: '#96603a', deskL: '#d09a66', wallP: '#8fb3b0', wallQ: '#7ba29f', felt: '#5b4a6a', cur: '#f3dfc0', mug: '#d8543f', floorC: '#a7a49e', hallW: '#b9a792', hallC: '#8f7f70', steelD: '#5d6878', melt: '#ff8a2a', meltL: '#ffc04a', lining: '#8a5f4c', shell: '#4c5668',
    torii: '#d3452f', fuji: '#6f86b8', gr: '#8fbf62', dirt: '#a68a6c', dirt2: '#8d7359', tv: '#4f5868', ribbon: '#3f72c4', sakA: '#f0a9bd', sakB: '#f7c6d2'};
  const g0 = G(scene), g1 = G(scene), g2 = G(scene), g3 = G(scene), g4 = G(scene), g5 = G(scene), g6 = G(scene), locs = [g0, g1, g2, g3, g4, g5, g6];
  const flat = (c, o = {}) => new THREE.MeshBasicMaterial({color: c, ...o});
  const KS = locs.map((g) => makeKit(g, pal));
  const cs = makeKit(sky, {}), cl = [[-52, 58, -170, 9], [46, 72, -200, 11], [2, 92, -220, 8]].map((c, i) => cs.cloud(sky, c[0], c[1], c[2], c[3], 20 + i));

  // ═══ 0 карьер
  const K = KS[0], up = {};
  { const f = (x, z) => { const d = Math.max(0, -z - 26 + Math.abs(x) * 0.12), st = Math.floor(d / 9), fr = (d / 9) % 1; return z > -26 ? -0.65 : -0.65 + Math.min(3, st + sm((fr - 0.55) / 0.3)) * 4.4; };
    hills(K, 'sandG', 60, -26, () => -0.65, 9); hills(K, 'terr', -25, -130, f, 3.2); }
  for (let i = 0; i < 26; i++) { const x = (hash3(i, 1, 1) - 0.5) * 70, z = -10 - hash3(i, 2, 1) * 14; K.add(K.blob(0.5 + hash3(i, 5, 1) * 1.3, i, 0.3, 1.6, 1.2, 0.8, 1), i % 2 ? 'terr2' : 'terr', x, 0.2, z); }
  const loose = G(g0); { const r = rnd(31); heap(K, loose, 18, (i, D) => { D.position.set(-5.5 + r() * 6.2, 0.02 + i * 0.004, 3.6 + r() * 7); D.rotation.set(-Math.PI / 2 + (r() - 0.5) * 0.24, (r() - 0.5) * 0.2, r() * 6.3); }, 1.4); for (let i = 0; i < 17; i++) { const q = 0.25 + r() * 0.5; K.add(K.blob(q, i + 60, 0.35, 1.7, 1.2, 0.8, 1), ['ore', 'stone', 'terr2'][i % 3], 1.2 + r() * 3.6, q * 0.3 - 0.1, 3.6 + r() * 7, {parent: loose, rot: [i, i * 2, 0]}); } }
  // самосвал вдали
  const truck = G(g0, 14, 0, -20); { const o = {parent: truck}; K.box(9, 1, 3.6, 'truck', 0, 2.2, 0, o); K.box(2.6, 2.6, 3, 'truck', -3.4, 4, 0, o); K.box(1.2, 1.3, 3.06, 'scrL', -4.2, 4.4, 0, o); const b = K.box(6.2, 2.4, 4.4, 'truck', 1.5, 4.3, 0, {parent: truck, rot: [0, 0, 0.1]}); K.box(3, 0.5, 4.2, 'truck', -3, 5.9, 0, o); K.add(K.blob(2.4, 7, 0.25, 1.6, 1.2, 0.5, 0.8), 'ore', 1.6, 5.5, 0, o); for (const x of [-2.9, 1.2, 3.6]) for (const z of [-1.9, 1.9]) { K.cyl(1.35, 1.35, 1, 'tyreD', x, 1.35, z, {parent: truck, rot: [Math.PI / 2, 0, 0], seg: 16}); K.cyl(0.6, 0.6, 1.1, 'truck', x, 1.35, z, {parent: truck, rot: [Math.PI / 2, 0, 0], seg: 10}); } }
  const crate = (cx) => { const W = 4.1, H = 3.1, o = {}; K.box(W + 0.3, 0.3, W + 0.3, 'plank2', cx, 0.15, 0); for (let r = 0; r < 4; r++) for (const s of [-1, 1]) { K.box(W, 0.66, 0.16, r % 2 ? 'plank' : 'plank2', cx, 0.68 + r * 0.74, s * W / 2, {r: 0.04}); K.box(0.16, 0.66, W, r % 2 ? 'plank' : 'plank2', cx + s * W / 2, 0.68 + r * 0.74, 0, {r: 0.04}); } for (const a of [-1, 1]) for (const b of [-1, 1]) K.box(0.36, H + 0.2, 0.36, 'deskD', cx + a * (W / 2 + 0.06), H / 2 + 0.22, b * (W / 2 + 0.06), {r: 0.05}); };
  const PX = -1.95, OX = 2.75; crate(PX); crate(OX);
  K.add(K.blob(1.95, 3, 0.05, 1, 1, 0.75, 1, 2), 'scr', PX, 2.5, 0); K.add(K.blob(1.95, 4, 0.05, 1, 1, 0.5, 1, 2), 'terr2', OX, 2.7, 0);
  { const r = rnd(5); heap(K, g0, 230, (i, D) => { const x = (r() - 0.5) * 3.5, z = (r() - 0.5) * 3.5, h = 3.35 + 1.0 * (1 - (x * x + z * z) / 6.2) - r() * 0.3; D.position.set(PX + x, h, z); D.rotation.set(-Math.PI / 2 + (r() - 0.5) * 1.2, (r() - 0.5) * 1.0, r() * 6.3); }, 1.45); }
  { const r = rnd(8); for (let i = 0; i < 95; i++) { const x = (r() - 0.5) * 3.5, z = (r() - 0.5) * 3.5, s = 0.3 + r() * 0.28; K.add(K.blob(s, i, 0.35, 1.7, 1.2, 0.8, 1), ['ore', 'stone', 'terr2'][i % 3], OX + x, 3.3 + 0.55 * (1 - (x * x + z * z) / 6.2), z, {rot: [i, i * 2, 0]}); } }
  const rainN = 44, rain = heap(K, g0, rainN, (i, D) => { D.position.y = -99; }, 1.35);
  const coinG = new THREE.CylinderGeometry(0.62, 0.62, 0.115, 28), coins = new THREE.InstancedMesh(coinG, new THREE.MeshStandardMaterial({color: '#fff', roughness: 0.45, metalness: 0.15, emissive: new THREE.Color('#7a4a00'), emissiveIntensity: 0.35}), 61);
  { const c = new THREE.Color(); for (let i = 0; i < 61; i++) coins.setColorAt(i, c.set(i % 2 ? '#f6c63a' : '#e3a424')); coins.castShadow = coins.receiveShadow = true; coins.frustumCulled = false; g0.add(coins); }
  K.cyl(1, 1.1, 0.24, 'stone', -4.85, 0.12, 1.2, {seg: 24}); K.cyl(0.8, 0.95, 1.9, 'stone', 5.75, 0.95, 1.4, {seg: 24});
  const cloth = K.box(7.6, 0.16, 7.2, 'ribbon', 0, 0.08, 7.2, {r: 0.05}); const rings = []; { const rg = new THREE.TorusGeometry(0.26, 0.062, 8, 22), rm = K.M('gold', {metal: 0.15, rough: 0.4, smooth: true}); for (let i = 0; i < 100; i++) { const m = K.add(rg, 'gold', 0, 0, 0, {material: rm}); rings.push(m); } }

  // ═══ 1 стол
  const K1 = KS[1]; { const {box, cyl, add} = K1;
    box(60, 0.8, 16.5, 'desk', 0, -0.4, -3.9, {r: 0.1}); for (let i = 0; i < 7; i++) box(60, 0.03, 0.06, 'deskD', 0, 0.016, -11 + i * 2.2, {cast: false});
    box(24, 14, 0.7, 'deskD', -19, -8, 3.6, {r: 0.1}); box(24, 14, 0.7, 'deskD', 19, -8, 3.6, {r: 0.1}); box(14.4, 9.6, 0.7, 'deskD', 0, -10.4, 3.6, {r: 0.1}); box(13.6, 4.2, 0.3, 'scr', 0, -2.9, -3.2);
    for (const s of [-1, 1]) { box(17, 4, 0.4, 'desk', s * 18, -3.2, 4.1, {r: 0.12}); cyl(0.5, 0.5, 0.7, 'gold', s * 18, -3.2, 4.6, {rot: [Math.PI / 2, 0, 0], seg: 16}); box(17, 4, 0.4, 'desk', s * 18, -8.2, 4.1, {r: 0.12}); }
    box(160, 90, 1, 'wallP', 0, 20, -24); for (let i = -9; i < 10; i++) box(1.1, 90, 0.4, 'wallQ', i * 5.2, 20, -23.4, {cast: false}); box(160, 1, 70, 'deskL', 0, -30, 8);
    // окно
    box(17, 21, 0.8, 'white', -13, 17, -23, {r: 0.1}); for (const x of [-4, 4]) for (const y of [-5, 5]) add(new THREE.PlaneGeometry(7, 9), 'x', -13 + x, 17 + y, -22.4, {cast: false, recv: false, material: flat('#bfe0f2')});
    // полка с книгами, лампа, кружка, цветок
    box(17, 0.6, 4, 'desk', 14, 13, -21.5, {r: 0.08}); { const r = rnd(3); let x = 7; for (let i = 0; i < 12; i++) { const w = 0.8 + r() * 0.6, h = 4 + r() * 2.2; box(w, h, 2.8, ['mug', 'jarA', 'shutter', 'cur', 'ribbon'][i % 5], x + w / 2, 13.3 + h / 2, -21.5, {r: 0.06}); x += w + 0.08; } }
    cyl(1.5, 1.4, 3.2, 'mug', -9, 1.6, -5, {seg: 24}); cyl(1.25, 1.25, 0.1, 'deskD', -9, 3.22, -5, {seg: 24}); add(new THREE.TorusGeometry(0.9, 0.24, 8, 18), 'mug', -10.6, 1.7, -5);
    cyl(2, 2.3, 0.5, 'shutter', 11, 0.25, -7, {seg: 24}); K1.tube([[11, 0.4, -7], [12.6, 6, -7.5], [10.4, 11, -7], [8, 11.6, -6]], 0.22, 'metal'); cyl(0.8, 2.2, 2.2, 'shutter', 7.4, 11, -5.8, {rot: [0.2, 0, -0.5], seg: 24});
    // спичка: 2 мм = 0,1 ед.
    box(2.3, 0.1, 0.1, 'cur', 3.4, 0.06, 2.6, {r: 0.01}); add(K1.blob(0.105, 4, 0.1, 1, 1.4, 1, 1, 2), 'red', 2.2, 0.105, 2.6); }
  const crumb = K1.box(0.062, 0.062, 0.062, 'gold', 1.9, 0.032, 2.6, {r: 0.006, mat: {emissive: 1, ei: 0.35}});
  const drw = G(g1, 0, 0, 0); { const o = {parent: drw}; K1.box(13.4, 0.4, 9, 'deskL', 0, -4.9, -0.7, o); for (const s of [-1, 1]) K1.box(0.4, 3.4, 9, 'deskL', s * 6.6, -3.3, -0.7, o); K1.box(13.6, 3.4, 0.4, 'deskL', 0, -3.3, -5, o); K1.box(14.2, 4.2, 0.5, 'desk', 0, -3.1, 4.05, {parent: drw, r: 0.12}); K1.cyl(0.55, 0.55, 0.8, 'gold', 0, -3.1, 4.6, {parent: drw, rot: [Math.PI / 2, 0, 0], seg: 18}); K1.box(12.6, 0.1, 8.2, 'felt', 0, -4.6, -0.7, o);
    const Q = [[-4.4, -2.6, 0.3], [-1.6, -2.9, -0.2], [1.9, -2.5, 0.15], [4.7, -2.4, -0.35], [-4.5, 1.3, -0.15], [4.6, 1.5, 0.25], [1.6, 1.6, -0.5]];
    Q.forEach(([x, z, a], i) => { const g = G(drw, x, -4.3 + i * 0.012, z); g.rotation.set(0, a, 0); K1.box(1.9, 0.42, 3.7, PC[(i * 3 + 1) % 8], 0, 0, 0, {parent: g, r: 0.14}); K1.box(1.5, 0.06, i % 2 ? 1.7 : 2.7, i % 2 ? 'scrL' : 'scr', 0, 0.22, i % 2 ? -0.75 : 0, {parent: g, r: 0.02}); if (i % 2) for (let k = 0; k < 9; k++) K1.box(0.34, 0.08, 0.24, 'white', -0.45 + (k % 3) * 0.45, 0.23, 0.45 + Math.floor(k / 3) * 0.38, {parent: g, r: 0.03}); });
    K1.tube([[-2.6, -4.3, 2.4], [-1.4, -4.2, 0.8], [-0.2, -4.2, 2.2], [-1.6, -4.1, 2.8], [-2.9, -4.2, 1.4], [-2, -4.3, -0.4]], 0.09, 'white', {parent: drw, n: 60}); }
  // телефон-герой: 1 ед. = 2 см
  const ph = G(g1), pS = G(ph), pB = G(ph), pM = G(ph), pBt = G(ph), O = (p, r) => ({parent: p, r});
  K1.box(3.7, 7.6, 0.16, 'scr', 0, 0, 0.27, O(pS, 0.07)); K1.box(3.3, 6.7, 0.06, 'scrL', 0, 0, 0.36, O(pS, 0.02)); { const cc = ['mug', 'jarA', 'white', 'shutter', 'jarC', 'ribbon']; for (let i = 0; i < 12; i++) K1.box(0.62, 0.62, 0.05, cc[(i * 5) % 6], -1.05 + (i % 3) * 1.05, 2.4 - Math.floor(i / 3) * 1.1, 0.42, O(pS, 0.02)); }
  K1.box(3.8, 7.7, 0.3, 'body', 0, 0, -0.14, O(pB, 0.14)); K1.box(3.4, 7.3, 0.06, 'rim', 0, 0, 0.03, O(pB, 0.02)); K1.cyl(0.42, 0.42, 0.1, 'scr', -1.1, 3, -0.32, {parent: pB, rot: [Math.PI / 2, 0, 0], seg: 18});
  K1.box(3.1, 3.5, 0.16, 'batt', 0, -1.75, 0.1, O(pBt, 0.05)); K1.box(3.12, 0.7, 0.17, 'battD', 0, -0.4, 0.1, O(pBt, 0.05));
  K1.box(3.3, 3.4, 0.12, 'pcb', 0, 1.9, 0.08, O(pM, 0.04)); K1.box(1.15, 1.15, 0.14, 'chip', -0.75, 2.6, 0.2, O(pM, 0.03)); K1.box(0.8, 0.8, 0.12, 'chip2', 0.75, 2.8, 0.2, O(pM, 0.03)); K1.box(1.1, 0.5, 0.12, 'chip', 0.8, 1.95, 0.2, O(pM, 0.03)); K1.box(0.6, 0.6, 0.12, 'chip2', -0.95, 1.45, 0.2, O(pM, 0.03));
  const padM = K1.M('gold', {emissive: 1, ei: 0.2, rough: 0.4}); for (let i = 0; i < 9; i++) K1.box(0.2, 0.62, 0.07, 'gold', -1.28 + i * 0.32, 0.68, 0.17, {parent: pM, r: 0.02, material: padM}); for (const [x, y] of [[-1.4, 3.35], [1.4, 3.35], [1.4, 1.2]]) K1.add(new THREE.TorusGeometry(0.13, 0.05, 6, 14), 'gold', x, y, 0.16, {parent: pM, material: padM}); { const r = rnd(2); for (let i = 0; i < 16; i++) K1.box(0.16, 0.1, 0.1, i % 2 ? 'cur' : 'nick', -0.2 + (i % 4) * 0.2, 1.35 + Math.floor(i / 4) * 0.17, 0.19, O(pM, 0.01)); for (let i = 0; i < 6; i++) K1.box(0.035, 0.32, 0.03, 'pcbL', -1.28 + i * 0.32, 1.12, 0.15, {parent: pM, cast: false}); }

  // ═══ 2 позолота против волоса (в 100 раз)
  const K2 = KS[2]; K2.box(70, 1, 50, 'pcb', 0, -1.5, -18, {r: 0.05}); for (let i = -7; i < 8; i++) K2.box(0.9, 0.12, 46, 'pcbL', i * 4.6 - 1, -0.95, -20, {cast: false}); for (const [x, z, w, h] of [[-13, -12, 7, 3], [13, -14, 8, 4], [0, -20, 9, 3.4], [-22, -24, 9, 5], [24, -26, 10, 5]]) K2.box(w, h, 6, 'chip', x, h / 2 - 1, z, {r: 0.15});
  K2.box(3.6, 2.1, 5, 'cop', -2.1, 0.05, -1, {r: 0.05}); K2.box(3.6, 0.16, 5, 'nick', -2.1, 1.18, -1, {r: 0.02}); const film = K2.box(3.6, 0.045, 5, 'gold', -2.1, 1.285, -1, {r: 0.01, mat: {emissive: 1, ei: 0.45}});
  const hair = G(g2, 3.1, 1.25, 0); { K2.cyl(2.25, 2.25, 34, 'hairC', 0, 0, -15.4, {parent: hair, rot: [Math.PI / 2, 0, 0], seg: 30}); for (let i = 0; i < 9; i++) K2.cyl(2.25, 2.42, 1.7, 'hairC', 0, 0, 0.6 - i * 3.4, {parent: hair, rot: [Math.PI / 2, 0, 0], seg: 30}); K2.add(new THREE.CircleGeometry(2.36, 30), 'hairL', 0, 0, 1.62, {parent: hair, cast: false}); K2.add(new THREE.CircleGeometry(0.7, 20), 'hairC', 0, 0, 1.7, {parent: hair, cast: false}); }

  // ═══ 3 медь, серебро, золото
  const K3 = KS[3], ox = [], leds = [], puls = []; K3.box(70, 1, 60, 'pcb', 0, -0.5, -12, {r: 0.05}); for (const [x, z, w, h] of [[-11, -9, 6, 2.4], [11, -10, 7, 3], [0, -15, 10, 3], [-20, -20, 9, 4], [22, -22, 9, 4]]) K3.box(w, h, 6, 'chip', x, h / 2, z, {r: 0.15});
  [['#dd7a3e', '#4f9f86'], ['#e6ebf0', '#3a3a40'], [GOLD, GOLD]].forEach(([a, b], i) => { const x = (i - 1) * 3.4, m = new THREE.MeshStandardMaterial({color: a, roughness: 0.5, flatShading: true, emissive: new THREE.Color(i === 2 ? '#7a4a00' : '#000'), emissiveIntensity: 0.4});
    K3.box(2.4, 0.7, 5.4, 'cop', x, 0.42, 0.2, {r: 0.1, material: m}); K3.box(0.5, 0.1, 9, 'pcbL', x, 0.06, -6.5, {cast: false}); K3.box(0.5, 0.1, 2.4, 'pcbL', x, 0.06, 4, {cast: false});
    const spots = Array.from({length: 11}, (_, k) => K3.add(K3.blob(0.34, k + i * 20, 0.35, 2, 1.2, 0.35, 1), 'x', x + (hash3(k, i, 1) - 0.5) * 1.8, 0.8, 0.2 + (hash3(k, i, 2) - 0.5) * 4.4, {cast: false, material: new THREE.MeshStandardMaterial({color: i ? '#26262b' : '#7fc7a8', flatShading: true})}));
    ox.push([m, new THREE.Color(a), new THREE.Color(b), spots, i]); const lm = new THREE.MeshStandardMaterial({color: '#5ee07a', emissive: new THREE.Color('#39d060'), emissiveIntensity: 1}); K3.box(1.3, 0.4, 1.3, 'nick', x, 0.2, 5.5, {r: 0.06}); K3.add(new THREE.SphereGeometry(0.52, 20, 12), 'x', x, 0.55, 5.5, {material: lm}); leds.push([lm, i]);
    for (let k = 0; k < 5; k++) puls.push([K3.add(K3.blob(0.17, 3, 0.05, 1, 1, 1, 1, 2), 'x', x, 0.3, 0, {cast: false, material: flat('#fff3b0')}), i, k / 5, x]); });

  // ═══ 4 цех
  const K4 = KS[4]; { const {box, cyl, add} = K4; box(120, 1, 60, 'floorC', -8, -0.5, -14); for (let i = -6; i < 7; i++) box(0.12, 0.04, 58, 'hallC', -8 + i * 8, 0.03, -14, {cast: false}); box(120, 40, 1, 'hallW', -8, 20, -27);
    for (let i = -5; i < 6; i++) { box(1.6, 40, 1.6, 'hallC', -8 + i * 11, 20, -25.6); box(6, 13, 0.3, 'white', -2.5 + i * 11, 15, -26.3); for (const x of [-1.45, 1.45]) for (const y of [-4.1, 0, 4.1]) add(new THREE.PlaneGeometry(2.6, 3.7), 'x', -2.5 + i * 11 + x, 15 + y, -26, {cast: false, recv: false, material: flat('#cfe6f0')}); } box(120, 1.4, 1.4, 'truck', -8, 23, -14); }
  // ковш: половина чаши, срез z=0
  const FX = -20; { const prof = [[0, 0], [2.2, 0.15], [3.8, 1.2], [4.6, 3], [4.8, 5.2]], lathe = (off, role) => { const P = prof.map(([x, y], i) => new THREE.Vector2(x + (i ? off : 0), y - (i < 3 ? off * 0.8 : 0) + 0.9)); return K4.add(new THREE.LatheGeometry(P, 40, Math.PI / 2, Math.PI), role, FX, 0, 0, {mat: {side: THREE.DoubleSide, smooth: true}}); };
    lathe(0, 'lining'); lathe(0.95, 'shell'); const rimS = (a, b, role, z) => { const s = new THREE.Shape(); a.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); b.slice().reverse().forEach(([x, y]) => s.lineTo(x, y)); s.closePath(); K4.add(new THREE.ShapeGeometry(s), role, FX, 0, z, {cast: false, mat: {side: THREE.DoubleSide}}); };
    const mir = (off) => { const R = prof.map(([x, y], i) => [x + (i ? off : 0), y - (i < 3 ? off * 0.8 : 0) + 0.9]); return [...R.slice(1).reverse().map(([x, y]) => [-x, y]), ...R]; }; rimS(mir(0), mir(0.4), 'lining', 0.02); rimS(mir(0.4), mir(0.95), 'shell', 0.03);
    const s = new THREE.Shape(); const M = [[-4.62, 4.3], [-4.55, 3.9], [-3.8, 2.1], [-2.2, 1.05], [0, 0.9], [2.2, 1.05], [3.8, 2.1], [4.55, 3.9], [4.62, 4.3]]; M.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); K4.add(new THREE.ShapeGeometry(s), 'x', FX, 0, 0, {cast: false, recv: false, material: flat('#f98a35')});
    K4.add(new THREE.CircleGeometry(4.62, 40, 0, Math.PI).rotateX(-Math.PI / 2), 'x', FX, 4.3, 0, {cast: false, recv: false, material: flat('#ffb84e')});
    for (const sgn of [-1, 1]) { K4.box(1.2, 6, 1.6, 'steelD', FX + sgn * 6.6, 3, -1.2, {r: 0.1}); K4.cyl(0.55, 0.55, 2.2, 'truck', FX + sgn * 6, 5.2, -1.2, {rot: [0, 0, Math.PI / 2], seg: 16}); }
    K4.box(4.4, 0.5, 3.2, 'truck', FX + 5.4, 11.6, -2, {rot: [0, 0, 0.42], r: 0.06}); K4.box(4.4, 0.9, 0.2, 'steelD', FX + 5.4, 12, -0.4, {rot: [0, 0, 0.42], r: 0.04}); K4.box(0.5, 11, 0.5, 'steelD', FX + 7, 5.6, -3); }
  const fl = Array.from({length: 7}, (_, i) => { const m = K4.add(new THREE.ConeGeometry(0.5, 2.2, 7).translate(0, 1.1, 0), 'x', FX - 3 + i, 4.3, -1.4 - (i % 3) * 0.6, {cast: false, recv: false, material: flat(i % 2 ? '#ffd45e' : '#ff8f3a')}); m.userData.noLine = true; return m; });
  const NB = 16, bds = Array.from({length: NB}, (_, i) => { const g = G(g4); K4.box(1.25, 0.12, 0.95, 'pcb', 0, 0, 0, {parent: g, r: 0.02}); K4.box(0.42, 0.14, 0.42, 'chip', -0.2, 0.1, 0.1, {parent: g, r: 0.02}); for (let k = 0; k < 4; k++) K4.box(0.1, 0.05, 0.24, 'gold', 0.12 + k * 0.13, 0.08, 0.3, {parent: g, r: 0.01}); return g; });
  const dotG = K4.blob(0.115, 2, 0.1, 1.2, 1, 1, 1, 1), dots = Array.from({length: 80}, (_, i) => { let x, y; const r = (k) => hash3(i, k, 5); for (let k = 0; k < 20; k++) { x = (r(k) - 0.5) * 8.6; y = 1.1 + r(k + 40) * 2.95; if (Math.abs(x) < 1.4 + Math.sqrt(Math.max(0, y - 1.05)) * 1.65) break; } const m = K4.add(dotG, 'x', 0, 0, 0.14, {cast: false, recv: false, material: flat('#fff07a')}); return [m, x, y, i]; });
  const smk = K4.smoke(FX - 1, 5.4, -2.4, 6, 1.5);
  { const r = rnd(14); for (let i = 0; i < 34; i++) { const a = r() * 6.28, d = Math.sqrt(r()), g = G(g4, FX + 0.6 + Math.cos(a) * d * 4.6, 0.12 + 1.1 * (1 - d), 6.6 + Math.sin(a) * d * 2.2); g.rotation.set((r() - 0.5) * 0.7, r() * 6, (r() - 0.5) * 0.7); K4.box(1.7, 0.13, 1.2, i % 4 ? 'pcb' : 'pcbL', 0, 0, 0, {parent: g, r: 0.02}); K4.box(0.55, 0.16, 0.55, 'chip', -0.3, 0.1, 0.1, {parent: g, r: 0.02}); for (let k = 0; k < 4; k++) K4.box(0.13, 0.05, 0.3, 'gold', 0.16 + k * 0.17, 0.09, 0.38, {parent: g, r: 0.01}); }
    for (const [x, n] of [[-3.2, 4], [2.6, 6]]) { K4.box(4.6, 0.3, 3.2, 'plank', x, 0.15, 5.6, {r: 0.04}); for (let k = 0; k < n; k++) K4.box(4, 0.2, 2.7, k % 2 ? 'cop' : 'copL', x + (hash3(k, 1, 2) - 0.5) * 0.3, 0.43 + k * 0.23, 5.6, {r: 0.03}); } }
  // ванна электролиза
  { const {box} = K4; box(11.4, 0.6, 5.4, 'steelD', 0, 0.3, -1.4, {r: 0.08}); for (const s of [-1, 1]) box(0.45, 6.6, 5.4, 'steelD', s * 5.5, 3.4, -1.4, {r: 0.08}); box(11.4, 6.6, 0.45, 'steelD', 0, 3.4, -4.1, {r: 0.08});
    const wm = new THREE.MeshStandardMaterial({color: '#3f9ed0', transparent: true, opacity: 0.42, depthWrite: false, roughness: 0.4}); const w = K4.add(new THREE.BoxGeometry(10.5, 5.1, 4.9), 'x', 0, 3.2, -1.42, {cast: false, recv: false, material: wm, ro: 5}); w.userData.noLine = true; K4.add(new THREE.PlaneGeometry(10.5, 5.1), 'x', 0, 3.2, -3.8, {cast: false, material: flat('#8cc9e2')});
    box(12.2, 0.3, 0.5, 'copL', 0, 7.0, 0.3, {r: 0.05}); box(12.2, 0.3, 0.5, 'copL', 0, 7.0, -2.8, {r: 0.05}); for (let i = 1; i < 4; i++) { const g = G(g4, i * 17, 0, -9); box(11, 6.6, 6, 'steelD', 0, 3.3, 0, {parent: g, r: 0.1}); for (let k = 0; k < 7; k++) box(0.3, 1.6, 4.6, k % 2 ? 'copL' : 'cop', -4 + k * 1.3, 7, 0, {parent: g}); } }
  const an = G(g4), ca = G(g4); const anM = new THREE.MeshStandardMaterial({color: '#d9793f', roughness: 0.7, flatShading: true, emissive: new THREE.Color('#ff6a14'), emissiveIntensity: 0});
  const anP = K4.box(1.5, 4.3, 3.2, 'cop', 0, 0, 0, {parent: an, r: 0.06, material: anM}); K4.box(0.35, 0.8, 4, 'cop', 0, 2.45, 0, {parent: an, r: 0.05, material: anM}); const caP = K4.box(1, 4.3, 3.2, 'copL', 0, 0, 0, {parent: ca, r: 0.05}); K4.box(0.35, 0.8, 4, 'copL', 0, 2.45, 0, {parent: ca, r: 0.05});
  const hook = G(g4); K4.cyl(0.07, 0.07, 14, 'steelD', 0, 9.6, 0, {parent: hook, seg: 8}); K4.box(0.8, 0.8, 0.8, 'truck', 0, 3.2, 0, {parent: hook, r: 0.1});
  const ions = Array.from({length: 34}, (_, i) => [K4.add(K4.blob(0.16, 4, 0.05, 1, 1, 1, 1, 1), 'x', 0, 0, 0, {cast: false, recv: false, material: flat('#ff9a4d')}), i]);
  const bolt = Array.from({length: 12}, (_, i) => [K4.add(K4.blob(0.15, 6, 0.05, 1, 1, 1, 1, 1), 'x', 0, 7.3, 0.35, {cast: false, recv: false, material: flat('#fff6a8')}), i]);
  const flk = Array.from({length: 70}, (_, i) => [K4.add(K4.blob(0.13 + 0.06 * hash3(i, 1, 9), i, 0.3, 1.5, 1, 1, 1, 1), 'x', 0, 0, 0, {cast: false, recv: false, material: flat(i % 3 ? '#ffd23f' : '#ffe98a')}), i]);

  // ═══ 5 Япония
  const K5 = KS[5]; hills(K5, 'gr', 70, -120, (x, z) => (z < -50 ? (vnoise(x * 0.05, 0, z * 0.05)) * 9 : -0.75), 7); { const c = K5.add(new THREE.ConeGeometry(74, 62, 26, 5, true), 'fuji', -14, 28, -190, {cast: false, recv: false}); K5.add(new THREE.ConeGeometry(27.5, 22.6, 26, 1, true), 'snow', -14, 48.6, -190, {cast: false, recv: false});
    K5.box(52, 0.3, 66, 'stone', 0, -0.02, 6, {r: 0.05}); const tor = G(g5, 0, 0, -17); for (const s of [-1, 1]) { K5.cyl(0.75, 0.9, 17, 'torii', s * 7.4, 8.5, 0, {parent: tor, seg: 18}); K5.cyl(1.15, 1.2, 1.2, 'scr', s * 7.4, 0.6, 0, {parent: tor, seg: 18}); } K5.box(17.6, 1, 1, 'torii', 0, 13, 0, {parent: tor}); K5.box(21.5, 1.3, 1.6, 'torii', 0, 16.8, 0, {parent: tor}); K5.box(23, 0.7, 2.2, 'scr', 0, 17.8, 0, {parent: tor}); K5.box(1.2, 2.8, 0.8, 'torii', 0, 14.9, 0, {parent: tor});
    [[-17, -10], [17, -8], [-21, 6], [21, 8], [-14, -24], [15, -25]].forEach(([x, z], i) => K5.tree(x, 0, z, 4.4, 2, i * 3, {leafA: 'sakA', leafB: 'sakB'})); }
  const NP = 1500, pr = rnd(21), PP = Array.from({length: NP}, () => { const a = pr() * 6.283, d = Math.sqrt(pr()), h = 1 - d; return [Math.cos(a) * d * 9.6, h * 10.5 + 0.1, Math.sin(a) * d * 8, pr() * 6, pr() * 6, pr()]; });
  const mound = K5.add(new THREE.ConeGeometry(9.2, 10.2, 18, 3), 'scr', 0, 5, -3); const pileP = heap(K5, g5, NP, (i, D) => { const p = PP[i]; D.position.set(p[0], p[1], p[2] - 3); D.rotation.set(-1.1 + p[5], p[3], p[4]); }, 1.35); let lastTurn = 0;
  const MX = 50, MZ = 100; const md = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.21, 0.21, 0.07, 12).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({color: '#fff', roughness: 0.5, flatShading: true, emissive: new THREE.Color('#6a4200'), emissiveIntensity: 0.35}), MX * MZ); { const c = new THREE.Color(); for (let i = 0; i < MX * MZ; i++) { const x = i % MX; md.setColorAt(i, c.set(x < 17 ? '#cfd6dd' : x < 33 ? '#f6c336' : '#c97a3f')); } md.frustumCulled = false; md.castShadow = false; md.receiveShadow = true; g5.add(md); }
  const DD = new THREE.Object3D(); let lastM = -1;
  const setM = (u) => { if (u === lastM) return; lastM = u; for (let i = 0; i < MX * MZ; i++) { const x = i % MX, z = Math.floor(i / MX), k = sm((u * 1.35 - (z / MZ) * 1.0) / 0.3); DD.position.set((x - 24.5) * 0.52, 0.14 + 0.34 * k - (k < 0.01 ? 2 : 0) + Math.sin(k * Math.PI) * 1.2, -10 + z * 0.36); DD.rotation.set(-0.45 - (1 - k) * 5, 0, 0); DD.scale.setScalar(k < 0.3 ? 0.001 : Math.min(1, (k - 0.3) / 0.25 + 0.3)); DD.updateMatrix(); md.setMatrixAt(i, DD.matrix); } md.instanceMatrix.needsUpdate = true; };
  const hero = [[0, 'gold', '#f6c336', 7.4], [-4.7, 'silver', '#d5dbe2', 5.6], [4.7, 'cop', '#c97a3f', 5.0]].map(([x, role, , y], i) => { const g = G(g5, x, y, 4); const o = {parent: g}, rot = [Math.PI / 2, 0, 0], mm = {mat: {emissive: 1, ei: 0.12, rough: 0.45, smooth: false}}; K5.cyl(2.3, 2.3, 0.45, role, 0, 0, 0, {parent: g, rot, seg: 40, ...mm}); for (const s of [-1, 1]) { K5.add(new THREE.TorusGeometry(2.1, 0.16, 8, 40), role, 0, 0, s * 0.24, {parent: g, ...mm}); const sh = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 0.55 : 1.35; k ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } sh.closePath(); const e = new THREE.ExtrudeGeometry(sh, {depth: 0.18, bevelEnabled: false}); K5.add(e, role, 0, 0, s > 0 ? 0.2 : -0.38, {parent: g, ...mm}); }
    K5.box(0.9, 0.5, 0.3, role, 0, 2.5, 0, {...o, r: 0.05}); for (const s of [-1, 1]) K5.box(0.75, 4.2, 0.1, s > 0 ? 'ribbon' : 'cur', s * 0.62, 4.5, s * 0.06, {parent: g, rot: [0, 0, -s * 0.28], r: 0.02}); return [g, y, i]; });

  // ═══ 6 свалка
  const K6 = KS[6]; hills(K6, 'dirt', 60, -140, (x, z) => (z < -34 ? vnoise(x * 0.06, 2, z * 0.06) * 8 : -0.62), 6);
  { const r = rnd(9); K6.add(K6.blob(10, 5, 0.2, 1.2, 1.7, 0.62, 0.8, 2), 'dirt2', 0, 0.6, -20); const pc = ['tv', 'body', 'chip2', 'shutter', 'pcb', 'mug', 'nick', 'cur'];
    for (let i = 0; i < 230; i++) { const a = r() * 6.283, d = Math.sqrt(r()), x = Math.cos(a) * d * 17, z = Math.sin(a) * d * 8, h = 7.2 * (1 - d * d), s = 0.8 + r() * 1.1; const g = G(g6, x, h + 0.2, -20 + z); g.rotation.set((r() - 0.5) * 1.1, r() * 6.3, (r() - 0.5) * 1.1); const ty = i % 4, ro = pc[Math.floor(r() * 8)]; if (ty === 0) { K6.box(2.4 * s, 1.9 * s, 1.6 * s, ro, 0, 0, 0, {parent: g, r: 0.12}); K6.box(1.8 * s, 1.35 * s, 0.1, 'scr', 0, 0, 0.82 * s, {parent: g, r: 0.04}); } else if (ty === 1) { K6.box(2.6 * s, 0.16, 1.7 * s, 'pcb', 0, 0, 0, {parent: g}); K6.box(0.6 * s, 0.3, 0.6 * s, 'chip', 0.3, 0.16, 0, {parent: g}); } else if (ty === 2) { K6.box(1.1 * s, 2.2 * s, 0.3, ro, 0, 0, 0, {parent: g, r: 0.08}); K6.box(0.85 * s, 1.5 * s, 0.08, 'scrL', 0, 0.15, 0.17, {parent: g, r: 0.02}); } else K6.box(1.7 * s, 1.1 * s, 1.5 * s, ro, 0, 0, 0, {parent: g, r: 0.1}); } }
  const grd = Array.from({length: 100}, (_, i) => { const c = i % 10, r = Math.floor(i / 10), g = G(g6, (c - 4.5) * 0.98, 0.3, (r - 4.5) * 1.5 + 1); g.rotation.x = -Math.PI / 2; const good = r > 7 || (r === 7 && c < 2), bm = new THREE.MeshStandardMaterial({color: '#fff', flatShading: true}), sm2 = new THREE.MeshStandardMaterial({color: '#fff', flatShading: true, emissive: new THREE.Color('#39d060'), emissiveIntensity: 0}); K6.box(0.7, 1.24, 0.2, 'x', 0, 0, 0, {parent: g, r: 0.07, material: bm}); K6.box(0.56, 0.9, 0.06, 'x', 0, 0.06, 0.12, {parent: g, r: 0.02, material: sm2}); return {g, good, bm, sm2, c0: new THREE.Color(PC[(i * 7 + r) % 8]), i, r, c}; });
  const cG = new THREE.Color('#7d776f'), cS = new THREE.Color('#5c5751'), cOk = new THREE.Color('#5ee07a'), cSc = new THREE.Color('#7fb4d8');

  const wins = KS.flatMap((k) => k.wins), lamps = [];
  const animate = (q) => {
    const t = q.t, L = Math.round(q.loc ?? 0); locs.forEach((g, i) => { g.visible = i === L; }); sky.visible = true;
    cl.forEach((c, i) => { c.position.x = [-52, 46, 2][i] + t * 0.25; });
    if (L === 0) {
      const po = q.pour ?? 0; rain.b.visible = rain.sc.visible = po > 0.01; if (po > 0.01) rain.move((i, D) => { const u = (t * 0.62 + i / rainN) % 1, y = 17 - 13.2 * u * u - 0.4 * u; D.position.set(PX + (hash3(i, 1, 2) - 0.5) * 2.2, y, (hash3(i, 2, 2) - 0.5) * 2.2); D.rotation.set(i + t * 2.2, i * 2 + t * 1.4, i); D.scale.setScalar(u > 0.94 || i / rainN > po ? 0.001 : 1); });
      const n = q.coins ?? 0, one = q.one ?? 0; for (let i = 0; i < 61; i++) { const last = i === 60, k = last ? one : Math.min(1, Math.max(0, n - i)), y = last ? 2.53 : 0.3 + i * 0.117; DD.position.set(last ? 5.75 : -4.85 + (hash3(i, 4, 4) - 0.5) * 0.07, y + (1 - sm(k)) * (last ? 9 : 2.2), last ? 1.4 : 1.2 + (hash3(i, 5, 4) - 0.5) * 0.07); DD.rotation.set(last ? Math.PI / 2 * sm(k) : 0, last ? 0 : i, 0); DD.scale.setScalar(k > 0.001 ? Math.min(1, k * 4) : 0.0001); DD.updateMatrix(); coins.setMatrixAt(i, DD.matrix); } coins.instanceMatrix.needsUpdate = true;
      const R = q.rings ?? 0; cloth.visible = (q.cloth ?? 0) > 0.5; loose.visible = !cloth.visible; rings.forEach((m, i) => { const c = i % 10, r = Math.floor(i / 10), k = sm((R * 1.3 - ((c + (9 - r)) / 18)) / 0.3); m.visible = k > 0.01 && cloth.visible; m.position.set((c - 4.5) * 0.7, 0.23 + (1 - k) * 5, 7.2 + (r - 4.5) * 0.66); m.rotation.set(-Math.PI / 2 + (1 - k) * 4, 0, 0); });
      truck.position.x = 16 - ((q.tr ?? t) * 0.9) % 60; return;
    }
    if (L === 1) {
      const dr = q.dr ?? 0, u = q.up ?? 0, ex = q.ex ?? 0, off = q.off ?? 0; drw.position.z = -1 + 9 * dr; crumb.visible = (q.crumb ?? 0) > 0.5;
      ph.position.set(lerp(-1.7, 0, u), lerp(-4.05, 6.2, u) + (u > 0.99 ? 0.12 * Math.sin(t * 1.6) : 0), lerp(9.0, 0, u)); ph.rotation.set(-Math.PI / 2 * (1 - u), (q.yaw ?? 0) * Math.PI / 180, 0); ph.scale.setScalar(lerp(0.5, 1, u)); ph.visible = (q.hidePh ?? 0) < 0.5;
      pS.position.set(-ex * 4.3 - off * 4, ex * 0.6, ex * 1.6); pB.position.set(ex * 4.3 + off * 3, -ex * 0.6, -ex * 2.2); pBt.position.set(0, -ex * 1.3 - off * 2, 0); pM.position.set(0, ex * 0.55, ex * 0.4); padM.emissiveIntensity = 0.2 + 0.5 * (q.glow ?? 0); return;
    }
    if (L === 2) { const f = q.film ?? 1; film.visible = f > 0.01; film.scale.x = Math.max(0.01, f); film.position.x = -2.1 - 1.8 * (1 - f); hair.position.x = 2.5 + 11 * (1 - (q.hair ?? 1)); return; }
    if (L === 3) { const r = q.rot ?? 0; ox.forEach(([m, a, b, sp, i]) => { const k = i === 2 ? 0 : sm((r * 1.7 - i * 0.7)); m.color.copy(a).lerp(b, k); sp.forEach((s, j) => { const v = i === 2 ? 0 : sm((k * 1.6 - j / 11 * 0.8) / 0.6); s.visible = v > 0.02; s.scale.setScalar(Math.max(0.01, v)); }); if (i < 2) leds[i][0].emissiveIntensity = 1 - k; if (i < 2) leds[i][0].color.set('#5ee07a').lerp(cS, k); });
      puls.forEach(([m, i, o, x]) => { const k = i === 2 ? 0 : sm(r * 1.7 - i * 0.7), u = (t * 0.45 + o) % 1, z = -8 + u * 13.2; const dead = k > 0.5 && z > -2.6; m.visible = !dead; m.position.set(x, z > -2.6 && z < 3 ? 0.92 : 0.26, z); }); return; }
    if (L === 4) {
      const fe = q.feed ?? 0, mx = q.mix ?? 0; bds.forEach((g, i) => { const u = (t * 0.42 + i / NB) % 1, on = i / NB < fe, k = Math.min(1, u / 0.8); const y = 11.9 - 7.6 * k * k; g.visible = on && u < 0.86; g.position.set(FX + 3.4 - 3.8 * k + (hash3(i, 1, 3) - 0.5) * 1.6 * k, y - (u > 0.8 ? (u - 0.8) * 6 : 0), -0.9 + (hash3(i, 2, 3) - 0.5) * 0.9); g.rotation.set(u * 5 + i, i, 0.5 + u * 4); });
      fl.forEach((m, i) => { const b = fe * (0.75 + 0.25 * Math.sin(t * 5 + i * 2)); m.visible = b > 0.04; m.scale.set(b, b * (0.9 + 0.25 * Math.sin(t * 6.3 + i)), b); }); smk(t, fe);
      dots.forEach(([m, x, y, i]) => { const k = sm((mx * 1.5 - (i / 80) * 0.6) / 0.9), a = t * 0.7 + i; m.visible = mx > i / 160; m.position.set(FX + lerp((hash3(i, 7, 7) - 0.5) * 2, x, k) + 0.07 * Math.sin(a), lerp(4.1, y, k) + 0.07 * Math.cos(a * 1.2), 0.16); });
      const dip = q.dip ?? 1, hot = q.hot ?? 0, cu = q.cur ?? 0, w = lerp(1.5, 0.5, cu), wc = lerp(0.35, 1.45, cu), gd = q.gold ?? 0; an.position.set(-2.3, 4.1 + (1 - dip) * 9, -1.2); anP.scale.x = w / 1.5; anM.emissiveIntensity = hot * 1.1; ca.position.set(2.3, 4.1, -1.2); caP.scale.x = wc; hook.position.set(-2.3, an.position.y + (q.hk ?? 0) * 12, -1.2); hook.visible = (q.hk ?? 0) < 0.98;
      const fon = q.flow ?? 0; ions.forEach(([m, i]) => { const u = (t * 0.33 + i / 34) % 1; m.visible = fon > i / 34 + 0.01; m.position.set(lerp(-2.3 + w / 2, 2.3 - wc / 2, u), 2.2 + 3.8 * hash3(i, 3, 6) + 0.12 * Math.sin(u * 9 + i), -2.4 + 2.9 * hash3(i, 5, 6)); m.scale.setScalar(Math.max(0.01, Math.min(1, u * 8, (1 - u) * 8))); });
      bolt.forEach(([m, i]) => { const u = (t * 0.5 + i / 12) % 1; m.visible = fon > 0.05; m.position.x = -5.6 + u * 11.2; });
      flk.forEach(([m, i]) => { const h = (k) => hash3(i, k, 8), st = (i / 70) * 0.72, k = Math.min(1, Math.max(0, (gd - st) / 0.28)), y0 = 2.3 + 3.6 * h(1), xx = -2.3 + 0.76 * (h(2) - 0.5) * 1.1, a = i * 2.4, rr = 1.7 * Math.sqrt(h(3)), yb = 0.72 + 0.55 * (1 - rr / 1.7) * h(4); m.visible = (q.hot ?? 0) < 0.6 && dip > 0.98; m.position.set(lerp(xx, -2.3 + Math.cos(a) * rr * 1.3, sm(k)), lerp(y0, yb, k * k), 0.52 + (k > 0 ? 0.12 : 0)); });
      return;
    }
    if (L === 5) { const u = q.turn ?? 0, k = sm(u * 1.5); if (lastTurn !== k) { lastTurn = k; pileP.move((i, D) => { const p = PP[i], v = Math.max(0.001, 1 - sm((k * 1.6 - p[1] / 11 * -0.5 - 0.5 - (1 - p[1] / 11) * 0.3) / 0.5)); D.position.set(p[0], p[1] * (1 - k), p[2] - 3); D.rotation.set(-1.1 + p[5], p[3], p[4]); D.scale.setScalar(v); }); } { const e = Math.max(0.001, 1 - k * 1.7); mound.scale.set(0.4 + 0.6 * e, e, 0.4 + 0.6 * e); mound.position.y = 5 * e - 0.1; mound.visible = e > 0.02; } pileP.b.visible = pileP.sc.visible = k < 0.995; md.visible = u > 0.01; setM(u);
      hero.forEach(([g, y, i]) => { const h = sm(((q.hero ?? 0) * 1.5 - i * 0.25)); g.visible = h > 0.01; g.position.y = y + (1 - h) * 22; g.rotation.y = 0.45 * Math.sin(t * 1.1 + i) + (1 - h) * 5; }); return; }
    if (L === 6) { const u = q.grid ?? 0; grd.forEach((o) => { const k = o.good ? sm((u - 0.05 - o.c * 0.015) / 0.2) : sm((u - 0.3 - (7 - o.r) * 0.05 - hash3(o.i, 1, 1) * 0.08) / 0.2); if (o.good) { o.bm.color.copy(o.c0); o.sm2.color.copy(cSc).lerp(cOk, k); o.sm2.emissiveIntensity = 0.9 * k; o.g.position.y = 0.3 + 0.45 * Math.sin(k * Math.PI); } else { o.bm.color.copy(o.c0).lerp(cG, k); o.sm2.color.copy(cSc).lerp(cS, k); o.g.position.y = 0.3 - 0.14 * k; } }); }
  };
  return {animate, wins, lamps};
}
