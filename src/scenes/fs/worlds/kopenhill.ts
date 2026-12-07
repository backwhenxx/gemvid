// @ts-nocheck
// Мир «Как устроен CopenHill» (07.12, Хм, интересно!): мусорный завод в Копенгагене с горнолыжным склоном на крыше (1 ед. = 2 м).
// Структура — как solbash.ts. Корпус-клин x −50..50 (низ склона слева, верх 42 = 85 м справа), z −18..18.
// Фасад z+ снимается (facade 1 → 0), внутри слева направо: разгрузка с мусоровозом, бункер-яма с горой мусора и мостовым краном
// с клешнёй, воронка, печь с решёткой и огнём, котёл, фильтры, машзал с турбиной, труба 124 м. Справа — город (цветные дома),
// трубы теплосети; слева — гавань с кораблём, в море ветряки.
// q: t, facade, dump (кузов мусоровоза 0..1), grab (цикл клешни 0..1), fire, steam, heat (точки в теплосети), ash (лента шлака),
//    ship (0 далеко → 1 у причала), lift (подъёмник едет всегда по t).
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 0.5;
const X0 = -50, X1 = 50, ZB = -18, ZF = 18, XT = 40, HT = 42;
const RH = (x) => (x >= XT ? HT : 6 + (x - X0) * (HT - 6) / (XT - X0)); // высота крыши
const ANG = Math.atan2(HT - 6, XT - X0), SL = Math.hypot(HT - 6, XT - X0);
const PIT = [-30, -10], PY = -8; // бункер по x, дно
const CRY = 11; // высота моста крана
const HOP = -5; // воронка по x
const FX = [-3, 11]; // печь/котёл по x
const QX = -80; // причал
const COL = {ground: '#b9b4a6', asph: '#6a6d76', facade: '#9a8f86', facadeD: '#7d746c', inner: '#ddd6cb', innerD: '#b8afa3', slab: '#8d8f94',
  turf: '#6fa55a', lane: '#9ccc78', soilC: '#7a5a48', conc: '#cfcac0', bagA: '#4a4f5a', bagB: '#3f7a52', bagC: '#4f78a8', bagD: '#c9b48a', bagE: '#8a5a44', bagF: '#d8d2c4',
  truck: '#f2f0ea', truck2: '#3f8a5a', crane: '#e0b040', claw: '#5a6068', fire: '#ff8a2a', fire2: '#ffd060', refr: '#7a3e32', tube: '#8a949e', drum: '#c8cdd2',
  filt: '#cfd4d8', turb: '#5f8a6e', gen: '#c9a43a', chim: '#e6e1d8', pipeH: '#d8643a', pipeC: '#4f8fe8', water: '#5f8fb0', hull: '#2f4a6a', hull2: '#b8463a',
  bale: '#f4f2ec', cabin: '#f2f0ea', wt: '#f4f4f2', ash: '#5a5650', green: '#62a85c', roofR: '#a8584a', roofG: '#5a6a72'};
export const T = {
  slope: [-6, RH(-6) + 1.5, 4], top: [46, 63, -10], bunker: [-22, -2, 10], claw: [-20, 6, 2], hopper: [HOP, 10.5, 6],
  fire: [4, 3.2, 8], boiler: [4, 18, 6], turb: [34, 3, 6], heat: [62, 1.5, 12], filt: [19, 10, 6], ash: [12, 1, 13],
  ship: [-92, 4, -8], city: [110, 10, -20], truck: [-37, 2.5, 6], chim: [46, 50, -10],
};
export const CAMS = {
  hook: {pos: [-78, 10, 66], look: [-4, 22, -2], fov: 50},
  hook2: {pos: [-70, 16, 78], look: [4, 26, -4], fov: 50},
  wide: {pos: [-10, 72, 140], look: [8, 14, -10], fov: 56},
  bunker: {pos: [-34, 9, 50], look: [-24, 1, 0], fov: 46},
  claw: {pos: [-22, 12, 40], look: [-14, 5, 0], fov: 46},
  fire: {pos: [2, 9, 34], look: [3, 5, 0], fov: 46},
  boiler: {pos: [10, 20, 52], look: [6, 15, 0], fov: 46},
  turb: {pos: [24, 13, 30], look: [34, 4, 2], fov: 46},
  heat: {pos: [84, 22, 66], look: [74, 5, 2], fov: 46},
  ash: {pos: [16, 14, 46], look: [16, 9, 0], fov: 46},
  ship: {pos: [-58, 22, 30], look: [-96, 0, -34], fov: 46},
  end: {pos: [-60, 34, 110], look: [4, 26, -6], fov: 46},
  cover: {pos: [-76, 12, 70], look: [-2, 24, -2], fov: 50},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 180; scene.fog.far = 560; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -110; c.right = 110; c.top = 110; c.bottom = -110; c.far = 400; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, COL);
  const {add, box, cyl, blob, cloud} = K;
  const r0 = rnd(11);

  // ── земля: плиты вокруг корпуса (верх y=0), под корпусом — бетонный пол на грунте, яма бункера
  box(290, 12, 170, 'ground', 65, -6, 18 + 85, {r: 0.05, cast: false}); // перед корпусом z 18..188, x −50..210
  box(290, 12, 150, 'ground', 65, -6, -18 - 75, {r: 0.05, cast: false});     // за корпусом
  box(30, 12, 36, 'ground', -65, -6, 0, {r: 0.05, cast: false});            // слева до причала
  box(160, 12, 36, 'ground', 130, -6, 0, {r: 0.05, cast: false});           // справа
  // под корпусом: грунт + бетонный пол (срез спереди виден)
  for (const [a, b] of [[X0, PIT[0]], [PIT[1], X1]]) { box(b - a, 11.6, 36, 'soilC', (a + b) / 2, -6.2, 0, {r: 0.02, cast: false}); box(b - a, 0.4, 36, 'conc', (a + b) / 2, -0.2, 0, {r: 0.02, cast: false}); }
  box(PIT[1] - PIT[0], 3.6, 36, 'soilC', (PIT[0] + PIT[1]) / 2, -10.2, 0, {r: 0.02, cast: false});
  box(PIT[1] - PIT[0], 0.4, 36, 'conc', (PIT[0] + PIT[1]) / 2, PY - 0.2, 0, {r: 0.02, cast: false});
  for (const x of PIT) box(0.8, 8.4, 35.6, 'innerD', x + (x === PIT[0] ? 0.42 : -0.42), -4, 0, {r: 0.04, cast: false});
  box(PIT[1] - PIT[0] - 1.6, 8.4, 0.8, 'innerD', (PIT[0] + PIT[1]) / 2, -4, ZB + 0.42, {r: 0.04, cast: false});
  // дорога перед заводом и разметка
  box(250, 0.1, 9, 'asph', 80, 0.04, 30, {r: 0.02, cast: false});
  for (let i = 0; i < 36; i++) box(3, 0.06, 0.35, 'bale', -40 + i * 7, 0.1, 30, {r: 0.02, cast: false, recv: false});
  // причал и вода
  box(4, 13, 36 + 340, 'conc', QX + 2, -6.3, -60 + 22, {r: 0.05, cast: false});
  const water = add(new THREE.PlaneGeometry(1400, 1400), 'water', QX - 700, -1.6, -100, {rot: [-Math.PI / 2, 0, 0], cast: false, mat: {}}); water.renderOrder = 1;
  for (let i = 0; i < 16; i++) box(0.6, 1.2, 0.6, 'claw', QX + 0.6, 0.6, -150 + i * 12, {r: 0.08, cast: false});
  const clouds = [cloud(sky, -90, 80, -220, 6, 71), cloud(sky, 40, 92, -240, 7, 72), cloud(sky, 150, 74, -200, 5, 73), cloud(sky, -190, 70, -160, 5, 74)];

  // ── корпус: задняя стена по профилю, торцы, плита крыши, газон склона, полосы трасс
  const prof = new THREE.Shape(); prof.moveTo(X0, 0); prof.lineTo(X1, 0); prof.lineTo(X1, HT); prof.lineTo(XT, HT); prof.lineTo(X0, 6); prof.closePath();
  const wallG = new THREE.ExtrudeGeometry(prof, {depth: 0.8, bevelEnabled: false});
  add(wallG, 'inner', 0, 0.02, ZB - 0.8, {});
  // наружные «кирпичи» фасада на задней стене (видны с дальних планов)
  for (let y = 3; y < HT; y += 4.5) { const xa = y <= 6 ? X0 : X0 + (y - 6) / (HT - 6) * (XT - X0); box(X1 - xa - 1.2, 1.6, 0.4, 'facadeD', (xa + X1) / 2 + 0.3, y, ZB - 1.0, {r: 0.05, cast: false}); }
  for (let x = X0 + 6; x < X1; x += 8) { const h = RH(x) - 0.6; box(0.9, h, 0.6, 'slab', x, h / 2 + 0.02, ZB + 0.3, {r: 0.05, cast: false}); }
  for (const y of [8, 16, 24, 32]) { const xa = y <= 6 ? X0 : X0 + (y - 6) / (HT - 6) * (XT - X0) + 1; box(X1 - xa - 0.5, 0.6, 0.5, 'slab', (xa + X1) / 2, y, ZB + 0.45, {r: 0.05, cast: false}); }
  box(0.8, HT, 36.8, 'facade', X1 + 0.4, HT / 2 + 0.02, 0, {r: 0.05});
  box(0.8, 6, 36.8, 'facade', X0 - 0.4, 3.02, 0, {r: 0.05});
  const roof = new THREE.Group(); roof.position.set((X0 + XT) / 2, (6 + HT) / 2, 0); roof.rotation.z = ANG; scene.add(roof);
  box(SL + 0.8, 1.2, 37.6, 'slab', 0, 0.6, 0, {parent: roof, r: 0.05, cast: false});
  box(SL + 0.8, 0.5, 37.6, 'turf', 0, 1.45, 0, {parent: roof, r: 0.05, cast: false});
  for (const z of [-4, 6]) box(SL - 2, 0.14, 6, 'lane', 0, 1.69, z, {parent: roof, r: 0.03, cast: false});
  box(X1 - XT + 0.8, 1.2, 37.6, 'slab', (XT + X1) / 2, HT + 0.6, 0, {r: 0.05, cast: false});
  box(X1 - XT + 0.8, 0.5, 37.6, 'turf', (XT + X1) / 2, HT + 1.45, 0, {r: 0.05, cast: false});
  const RY = (x) => RH(x) + 1.7 / Math.cos(ANG) * (x < XT ? 1 : 0) + (x >= XT ? 1.7 : 0); // верх газона
  // деревья по краям склона и на верхней площадке
  for (let i = 0; i < 12; i++) { const x = -44 + i * 7.2 + r0() * 2; for (const z of [-16, 15.5]) K.tree(x, RY(x) - 0.2, z + (r0() - 0.5), 2.4 + r0() * 1.2, 1.1, 100 + i * 2 + (z > 0 ? 1 : 0)); }
  for (const [x, z] of [[43, 6], [47, 10], [44, 13]]) K.tree(x, HT + 1.5, z, 3, 1.2, 200 + x);
  // кафе наверху и смотровая
  box(7, 3, 6, 'inner', 45, HT + 3.2, 3, {r: 0.1}); for (const dx of [-2, 0, 2]) box(1.4, 1.2, 0.12, 'glass', 45 + dx, HT + 3.4, 6.04, {r: 0.02, cast: false, mat: {emissive: 1, win: 1, ei: 0.7}});
  // бугельный подъёмник: опоры, трос, бугели
  const LZ = -12, lp = (x) => new THREE.Vector3(x, RY(x) + 3.2, LZ);
  for (let x = -46; x <= 38; x += 12) { cyl(0.22, 0.28, 3.6, 'claw', x, RY(x) + 1.6, LZ, {seg: 6}); box(0.3, 0.3, 1.8, 'claw', x, RY(x) + 3.3, LZ, {r: 0.05}); }
  { const a = lp(-46), b = lp(38), d = b.clone().sub(a), L = d.length(); const g = new THREE.CylinderGeometry(0.05, 0.05, L, 4); for (const dz of [-0.7, 0.7]) { const m = add(g, 'claw', (a.x + b.x) / 2, (a.y + b.y) / 2, LZ + dz, {cast: false}); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); } }
  const bars = []; for (let i = 0; i < 9; i++) { const g = new THREE.Group(); scene.add(g); cyl(0.05, 0.05, 2.2, 'claw', 0, -1.1, 0, {parent: g, seg: 4, cast: false}); box(1.4, 0.18, 0.18, 'crane', 0, -2.2, 0, {parent: g, r: 0.04}); bars.push(g); }

  // ── снимаемый фасад (перед): клин по профилю + ряды «кирпичей»
  const fac = new THREE.Group(); scene.add(fac);
  add(new THREE.ExtrudeGeometry(prof, {depth: 0.8, bevelEnabled: false}), 'facade', 0, 0.02, ZF, {parent: fac});
  for (let y = 3; y < HT; y += 4.5) { const xa = y <= 6 ? X0 : X0 + (y - 6) / (HT - 6) * (XT - X0); box(X1 - xa - 1.2, 1.6, 0.4, 'facadeD', (xa + X1) / 2 + 0.3, y, ZF + 1.0, {parent: fac, r: 0.05, cast: false}); }
  for (let i = 0; i < 6; i++) box(4, 3.4, 0.3, 'glassDark', -44 + i * 6, 2.2, ZF + 0.95, {parent: fac, r: 0.04, cast: false});

  // ── мусор в бункере: гора пакетов (InstancedMesh по цветам)
  const bagRoles = ['bagA', 'bagB', 'bagC', 'bagD', 'bagE', 'bagF'], rb = rnd(5);
  const pileH = (x, z) => PY + 5.5 + 1.6 * Math.cos((x + 20) * 0.16) - 0.004 * z * z;
  { const per = bagRoles.map(() => []); for (let i = 0; i < 900; i++) { const x = lerp(PIT[0] + 1.2, PIT[1] - 1.2, rb()), z = lerp(ZB + 1.2, ZF - 0.6, rb()), y = lerp(PY + 0.4, pileH(x, z), Math.sqrt(rb())); per[Math.floor(rb() * 6)].push([x, y, z, 0.55 + rb() * 0.5, rb() * 6]); }
    per.forEach((L, k) => { const im = new THREE.InstancedMesh(blob(1, 400 + k, 0.3, 1.4), K.M(bagRoles[k]), L.length); const m4 = new THREE.Matrix4(), qn = new THREE.Quaternion(), e = new THREE.Euler();
      L.forEach((p, i) => { qn.setFromEuler(e.set(p[4], p[4] * 1.3, 0)); m4.compose(new THREE.Vector3(p[0], p[1], p[2]), qn, new THREE.Vector3(p[3], p[3] * 0.8, p[3])); im.setMatrixAt(i, m4); }); im.castShadow = true; im.receiveShadow = true; scene.add(im); }); }

  // ── мусоровоз на разгрузке: шасси + кузов на шарнире (опрокидывается к яме)
  const TX = -36;
  box(6.5, 1.0, 2.6, 'claw', TX, 1.0, 6, {r: 0.1});
  box(2.0, 2.2, 2.5, 'truck', TX - 3.2, 2.0, 6, {r: 0.2}); box(0.12, 0.9, 2.0, 'glassDark', TX - 4.22, 2.5, 6, {r: 0.02, cast: false});
  for (const dx of [-3, 0.6, 2.4]) for (const dz of [-1.2, 1.2]) cyl(0.6, 0.6, 0.5, 'tyre', TX + dx, 0.62, 6 + dz, {seg: 12, rot: [Math.PI / 2, 0, 0]});
  const body = new THREE.Group(); body.position.set(TX + 3.0, 1.6, 6); scene.add(body);
  box(5.4, 2.6, 2.6, 'truck2', -2.7, 1.3, 0, {parent: body, r: 0.2}); box(0.3, 2.4, 2.4, 'truck', 0.05, 1.3, 0, {parent: body, r: 0.08});
  const fall = []; for (let i = 0; i < 10; i++) fall.push(add(blob(0.5 + 0.2 * (i % 3), 500 + i, 0.3, 1.4), bagRoles[i % 6], 0, 0, 0, {cast: false}));
  // второй мусоровоз едет по дороге
  const tr2 = new THREE.Group(); scene.add(tr2);
  box(5.2, 2.6, 2.6, 'truck2', 0.6, 2.4, 0, {parent: tr2, r: 0.2}); box(2.0, 2.2, 2.5, 'truck', -2.8, 2.0, 0, {parent: tr2, r: 0.2}); box(6.5, 1.0, 2.6, 'claw', 0, 1.0, 0, {parent: tr2, r: 0.1});
  for (const dx of [-2.8, 0.8, 2.6]) for (const dz of [-1.2, 1.2]) cyl(0.6, 0.6, 0.5, 'tyre', dx, 0.62, dz, {parent: tr2, seg: 12, rot: [Math.PI / 2, 0, 0]});

  // ── мостовой кран: рельсы вдоль стен, мост, тележка, трос, клешня из 6 лепестков
  for (const z of [ZB + 1.2, ZF - 1.2]) box(PIT[1] - PIT[0] + 14, 0.6, 0.6, 'claw', (PIT[0] + PIT[1]) / 2 + 5, CRY, z, {r: 0.05});
  const bridge = new THREE.Group(); bridge.position.set(-20, CRY + 0.8, 0); scene.add(bridge);
  box(1.4, 1.0, 35, 'crane', 0, 0, 0, {parent: bridge, r: 0.1}); box(2.4, 1.0, 2.4, 'crane', 0, -0.9, 4, {parent: bridge, r: 0.1});
  const cable = add(new THREE.CylinderGeometry(0.08, 0.08, 1, 5), 'claw', 0, 0, 4, {parent: bridge, cast: false});
  const claw = new THREE.Group(); scene.add(claw); cyl(0.9, 0.9, 1.0, 'claw', 0, 0.5, 0, {parent: claw, seg: 10});
  const petals = []; for (let k = 0; k < 6; k++) { const p = new THREE.Group(); p.rotation.y = k * Math.PI / 3; claw.add(p); const h = new THREE.Group(); h.position.set(0.7, 0, 0); p.add(h);
    box(0.35, 2.6, 1.0, 'crane', 0.25, -1.3, 0, {parent: h, r: 0.1}); petals.push(h); }
  const load = []; for (let i = 0; i < 6; i++) load.push(add(blob(0.55, 600 + i, 0.3, 1.4), bagRoles[i % 6], 0, 0, 0, {cast: false, parent: claw}));
  load.forEach((m, i) => m.position.set(0.5 * Math.cos(i), -1.4 - 0.3 * (i % 2), 0.5 * Math.sin(i * 1.7)));
  const drop = []; for (let i = 0; i < 6; i++) drop.push(add(blob(0.55, 700 + i, 0.3, 1.4), bagRoles[(i + 2) % 6], 0, 0, 0, {cast: false}));

  // ── воронка и печь с решёткой
  add(new THREE.CylinderGeometry(3.2, 1.2, 3.2, 10, 1, true), 'crane', HOP, 9, 6, {mat: {side: THREE.DoubleSide}});
  box(2.2, 5, 2.2, 'claw', HOP, 5.5, 6, {r: 0.1});
  box(FX[1] - FX[0], 0.6, 30, 'refr', (FX[0] + FX[1]) / 2, 8.3, -1, {r: 0.05}); // свод печи
  box(FX[1] - FX[0], 8, 0.8, 'refr', (FX[0] + FX[1]) / 2, 4, ZB + 1.4, {r: 0.05});
  for (const x of FX) box(0.8, 8, 30, 'refr', x, 4, -1, {r: 0.05});
  const grate = []; for (let i = 0; i < 7; i++) grate.push(box(2.1, 0.5, 26, 'refr', FX[0] + 1.2 + i * 1.9, 3.2 - i * 0.38, -1, {r: 0.05}));
  const fireM = new THREE.MeshStandardMaterial({color: COL.fire, emissive: new THREE.Color(COL.fire), emissiveIntensity: 1.1, flatShading: true, roughness: 1});
  const fireM2 = new THREE.MeshStandardMaterial({color: COL.fire2, emissive: new THREE.Color(COL.fire2), emissiveIntensity: 1.2, flatShading: true, roughness: 1});
  const flames = []; for (let i = 0; i < 28; i++) { const m = add(blob(1.1, 800 + i, 0.35, 1.5, 0.8, 1.6, 0.8), 'fire', 0, 0, 0, {material: i % 3 ? fireM : fireM2, cast: false, recv: false}); m.userData.p = [FX[0] + 1.6 + (i % 7) * 1.8, -12 + Math.floor(i / 7) * 6.5 + (i % 2) * 2, i * 1.3]; flames.push(m); }
  // ── котёл: стены с трубами, барабан наверху
  box(FX[1] - FX[0], 19, 0.8, 'innerD', (FX[0] + FX[1]) / 2, 18.2, ZB + 1.4, {r: 0.05});
  for (const x of FX) box(0.8, 19, 30, 'innerD', x, 18.2, -1, {r: 0.05});
  { const g = new THREE.CylinderGeometry(0.28, 0.28, 18, 6); for (let i = 0; i < 14; i++) add(g, 'tube', FX[0] + 1 + i * 0.95, 18.2, ZB + 2.1, {cast: false}); }
  cyl(1.4, 1.4, 26, 'drum', (FX[0] + FX[1]) / 2, 29.2, -1, {seg: 14, rot: [Math.PI / 2, 0, 0]});
  const gasM = new THREE.MeshBasicMaterial({color: '#ffb070', transparent: true, opacity: 0.55, depthWrite: false});
  const gas = []; for (let i = 0; i < 14; i++) { const m = add(blob(0.7, 900 + i, 0.3, 1.4), 'fire', 0, 0, 0, {material: gasM, cast: false, recv: false}); m.renderOrder = 7; gas.push(m); }
  // ── фильтры, дымоход к трубе, труба
  for (const [x, h] of [[16, 16], [22, 20]]) { cyl(2.4, 2.4, h, 'filt', x, h / 2 + 0.02, -6, {seg: 14}); cyl(1.2, 2.4, 2.4, 'filt', x, h + 1.2, -6, {seg: 14}); for (let k = 1; k < 4; k++) cyl(2.5, 2.5, 0.3, 'tube', x, k * h / 4, -6, {seg: 14}); }
  K.pipe([[FX[1] - 1, 24, -8], [16, 24, -8], [16, 19, -6]], 0.9, 'tube', {bend: 1.5});
  K.pipe([[16, 19.5, -6], [22, 24, -6], [44, 24, -10], [46, 22, -10]], 0.9, 'tube', {bend: 2});
  cyl(2.0, 2.4, 64 - 20, 'chim', 46, 20 + 22, -10, {seg: 16});
  for (const y of [50, 58]) cyl(2.15, 2.15, 0.8, 'hull2', 46, y, -10, {seg: 16});
  const steamTop = K.smoke(46, 64.5, -10, 7, 3.2);
  // ── машзал: турбина, генератор, вал, паропровод от барабана
  const TB = 34;
  box(16, 0.6, 14, 'innerD', TB + 2, 0.3, 4, {r: 0.05});
  cyl(2.2, 1.6, 8, 'turb', TB - 2, 3.4, 4, {seg: 16, rot: [0, 0, Math.PI / 2]});
  box(4.2, 3.8, 3.4, 'gen', TB + 5, 2.6, 4, {r: 0.2});
  const shaft = new THREE.Group(); shaft.position.set(TB + 2.4, 3.4, 4); scene.add(shaft);
  cyl(0.6, 0.6, 1.6, 'tube', 0, 0, 0, {parent: shaft, seg: 10, rot: [0, 0, Math.PI / 2]});
  for (let k = 0; k < 4; k++) box(1.62, 0.22, 0.26, k % 2 ? 'hull2' : 'gen', 0, 0.5 * Math.cos(k * Math.PI / 2), 0.5 * Math.sin(k * Math.PI / 2), {parent: shaft, r: 0.03, rot: [k * Math.PI / 2, 0, 0], cast: false});
  const stP = K.pipe([[FX[1] - 1, 29.2, 6], [26, 29.2, 6], [26, 6, 6], [TB - 5.5, 6, 4], [TB - 5.5, 3.4, 4]], 0.45, 'pipeH', {bend: 1.2});
  // теплосеть: две трубы из машзала в город
  const hP = K.pipe([[TB + 7, 1.2, 9], [X1 + 6, 1.2, 9], [X1 + 6, 1.2, 14], [96, 1.2, 14]], 0.55, 'pipeH', {bend: 1.5});
  const cP = K.pipe([[96, 1.2, 16.4], [X1 + 6 + 2.4, 1.2, 16.4], [X1 + 6 + 2.4, 1.2, 11.4], [TB + 7, 1.2, 11.4]], 0.55, 'pipeC', {bend: 1.5});
  for (let x = X1 + 10; x < 96; x += 6) for (const z of [14, 16.4]) box(0.5, 0.7, 0.9, 'claw', x, 0.36, z, {r: 0.04, cast: false});
  const dotG = new THREE.SphereGeometry(0.3, 8, 6), dmH = new THREE.MeshBasicMaterial({color: '#ffd08a'}), dmC = new THREE.MeshBasicMaterial({color: '#d8ecff'}), dmS = new THREE.MeshBasicMaterial({color: '#fff2dc'});
  const dH = [], dC = [], dS = []; for (let i = 0; i < 24; i++) { for (const [arr, mm] of [[dH, dmH], [dC, dmC], [dS, dmS]]) { const d = new THREE.Mesh(dotG, mm); d.renderOrder = 6; scene.add(d); arr.push(d); } }
  // ── шлак: лента из-под печи и куча в кузове самосвала
  const ashBelt = K.pipe([[FX[1] - 2, 0.9, 11], [FX[1] + 3, 0.9, 11], [FX[1] + 6, 3.0, 13]], 0.35, 'claw', {bend: 0.8});
  box(6, 2.2, 3, 'hull2', FX[1] + 9, 2.0, 13.5, {r: 0.15}); box(2, 2.4, 2.8, 'truck', FX[1] + 13, 2.0, 13.5, {r: 0.2});
  for (const dx of [-2, 1, 3.6]) for (const dz of [-1.3, 1.3]) cyl(0.6, 0.6, 0.5, 'tyre', FX[1] + 9 + dx, 0.62, 13.5 + dz, {seg: 12, rot: [Math.PI / 2, 0, 0]});
  const ashPile = add(blob(1.6, 990, 0.3, 1.4, 1.6, 0.6, 0.8), 'ash', FX[1] + 9, 3.3, 13.5, {cast: false});
  const ashD = []; for (let i = 0; i < 8; i++) { const m = add(blob(0.3, 1000 + i, 0.3, 1.4), 'ash', 0, 0, 0, {cast: false}); ashD.push(m); }

  // ── город справа: цветные дома с окнами и двускатными крышами (Копенгаген), кварталы до горизонта
  { const cols = ['#e8b04a', '#d8644a', '#4f8fb0', '#e8dcc4', '#7aa86a', '#c85a5a', '#f0c890', '#5a7ab0'], wG = new THREE.BoxGeometry(0.9, 1.3, 0.2), wins = [];
    const rr = rnd(21);
    for (let row = 0; row < 7; row++) { const z = 24 - row * 22; for (let i = 0; i < 9; i++) { const x = 70 + i * 7.2 + (row % 2) * 3.4 + (row === 0 && i < 4 ? 30 : 0); if (row === 0 && i >= 6) continue;
        const h = 7 + Math.floor(rr() * 4) * 2.2, w = 6.4, d = 9, c = cols[Math.floor(rr() * cols.length)];
        box(w, h, d, c, x, h / 2 + 0.02, z, {r: 0.06});
        const sh = new THREE.Shape(); sh.moveTo(-w / 2 - 0.2, 0); sh.lineTo(w / 2 + 0.2, 0); sh.lineTo(0, 2.8); sh.closePath();
        const rg = new THREE.ExtrudeGeometry(sh, {depth: d + 0.4, bevelEnabled: false}); rg.translate(0, 0, -(d + 0.4) / 2); add(rg, rr() < 0.6 ? 'roofR' : 'roofG', x, h + 0.02, z, {});
        for (let fy = 2.2; fy < h - 0.8; fy += 2.2) for (let fx = -2; fx <= 2; fx += 2) wins.push([x + fx, fy, z + d / 2 + 0.1]); } }
    const im = new THREE.InstancedMesh(wG, K.M('glassDark'), wins.length); const m4 = new THREE.Matrix4(); wins.forEach((p, i) => { m4.makeTranslation(p[0], p[1], p[2]); im.setMatrixAt(i, m4); }); scene.add(im); }
  // деревья вдоль дороги
  for (let i = 0; i < 14; i++) { const x = -40 + i * 8.5; if (x > 60) break; if (x > -44 && x < 24) continue; K.tree(x, 0, 36 + (i % 2), 3 + (i % 3) * 0.6, 1.3, 300 + i); }

  // ── ветряки в море (Миддельгрунден) и корабль с тюками мусора
  const rotors = []; for (let i = 0; i < 7; i++) { const x = -190 - i * 26, z = -90 - i * 22; cyl(0.9, 1.4, 40, 'wt', x, 20 - 1.6, z, {seg: 10}); box(3.4, 2, 2, 'wt', x, 40, z + 0.6, {r: 0.3});
    const g = new THREE.Group(); g.position.set(x, 40, z + 2); scene.add(g); for (let k = 0; k < 3; k++) box(1.0, 19, 0.3, 'wt', 0, 9.5, 0, {parent: g, r: 0.1, rot: [0, 0, 0]}).geometry && 0;
    g.children.forEach((b, k) => { b.position.set(9.5 * Math.sin(k * 2.094), 9.5 * Math.cos(k * 2.094), 0); b.rotation.z = -k * 2.094; }); rotors.push(g); }
  const ship = new THREE.Group(); scene.add(ship);
  { const sh = new THREE.Shape(); sh.moveTo(-4, -24); sh.lineTo(4, -24); sh.lineTo(4, 20); sh.lineTo(0, 26); sh.lineTo(-4, 20); sh.closePath();
    const hg = new THREE.ExtrudeGeometry(sh, {depth: 4.4, bevelEnabled: false}); hg.rotateX(Math.PI / 2); hg.translate(0, 3.0, 0); add(hg, 'hull', 0, 0, 0, {parent: ship});
    box(8.1, 0.8, 44, 'hull2', 0, -1.0, -2, {parent: ship, r: 0.05, cast: false});
    box(7, 5, 6, 'cabin', 0, 5.5, -19, {parent: ship, r: 0.2}); box(7.2, 1, 0.2, 'glassDark', 0, 7, -15.95, {parent: ship, r: 0.02, cast: false}); cyl(0.7, 0.7, 3, 'hull2', 0, 9, -21, {parent: ship, seg: 10});
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 2; k++) box(2.2, 1.8, 2.6, 'bale', -2.4 + j * 2.4, 4.0 + k * 1.85, -11 + i * 4.6, {parent: ship, r: 0.35}); }

  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    // фасад уезжает вверх
    const f = q.facade ?? 0; fac.visible = f > 0.002; fac.position.y = (1 - sm(f)) * 90;
    // подъёмник
    bars.forEach((g, i) => { const u = ((i / bars.length + t * 0.02) % 1 + 1) % 1, x = lerp(-45, 37, u); g.position.copy(lp(x)); g.position.z = LZ + 0.7; });
    // мусоровоз: кузов опрокидывается, пакеты сыплются в яму
    const dp = q.dump ?? 0; body.rotation.z = -0.75 * sm(dp * 1.6);
    fall.forEach((m, i) => { const u = (dp - 0.3 - i * 0.03) * 3, vis = u > 0 && u < 1; m.visible = vis; if (vis) { m.position.set(TX + 3.4 + u * 4 + (i % 3) * 0.5, 3 - u * u * 8 + (i % 2), 5 + (i % 4) * 0.7); m.rotation.set(u * 4 + i, i, u * 3); } });
    const tr = ((t * 0.07) % 1 + 1) % 1; tr2.position.set(lerp(150, -45, tr), 0, 29); tr2.rotation.y = 0;
    // клешня: вниз в кучу → сжать → вверх → к воронке → разжать
    const g = q.grab ?? 0, A = sm(g / 0.3), C = sm((g - 0.4) / 0.25), D = sm((g - 0.68) / 0.1);
    const cx = lerp(-21, HOP, sm((g - 0.45) / 0.25)), top = CRY - 1.2, low = pileH(-21, 4) + 2.6, cy = lerp(lerp(top, low, A), top, C);
    bridge.position.x = cx; claw.position.set(cx, cy, 4);
    cable.position.set(0, (cy - (CRY + 0.8) - 0.9) / 2 - 0.45, 0); cable.scale.y = Math.max(0.05, (CRY + 0.8 - 1.4) - cy);
    const closed = sm((g - 0.3) / 0.1) * (1 - D);
    petals.forEach((h) => { h.rotation.z = lerp(-0.55, 0.18, closed); });
    load.forEach((m) => { m.visible = closed > 0.5; });
    drop.forEach((m, i) => { const u = (g - 0.7) * 5 - i * 0.06, vis = u > 0 && u < 1; m.visible = vis; if (vis) m.position.set(HOP + (i % 3 - 1) * 0.6, cy - 1.6 - u * u * 6, 4 + (i % 2) * 1.2); });
    // огонь
    const fi = q.fire ?? 1; flames.forEach((m, i) => { const p = m.userData.p, s = (0.6 + 0.4 * Math.sin(t * 7 + p[2])) * fi; m.visible = fi > 0.02; m.position.set(p[0], 3.6 - (p[0] - FX[0]) * 0.2 + 0.4 * Math.sin(t * 5 + i), p[1]); m.scale.set(Math.max(0.01, s), Math.max(0.01, s * (1 + 0.3 * Math.sin(t * 9 + i))), Math.max(0.01, s)); });
    fireM.emissiveIntensity = 1.0 + 0.2 * Math.sin(t * 6); fireM2.emissiveIntensity = 1.1 + 0.25 * Math.sin(t * 8 + 1);
    gas.forEach((m, i) => { const u = ((i / gas.length + t * 0.15) % 1 + 1) % 1; m.visible = fi > 0.05; m.position.set(FX[0] + 2 + (i % 5) * 2.4, 9.5 + u * 17, -6 + (i % 3) * 3); m.scale.setScalar(Math.max(0.01, (0.7 + u * 0.8) * (1 - sm((u - 0.75) / 0.25)))); gasM.color.set('#ffb070').lerp(new THREE.Color('#c8c0b8'), 0.0); });
    // пар/турбина, теплосеть
    const st = q.steam ?? 1; shaft.rotation.x = t * 9 * st; steamTop(t, 1);
    const ht = q.heat ?? 1;
    for (let i = 0; i < 24; i++) { const u = ((i / 24 + t * 0.06) % 1 + 1) % 1;
      dH[i].position.copy(hP.userData.curve.getPointAt(u)).add(new THREE.Vector3(0, 0.55, 0)); dC[i].position.copy(cP.userData.curve.getPointAt(u)).add(new THREE.Vector3(0, 0.55, 0));
      dS[i].position.copy(stP.userData.curve.getPointAt(u)).add(new THREE.Vector3(0, 0, 0.5));
      const s1 = Math.max(0.01, sm(ht * 2)), s2 = Math.max(0.01, sm(st * 2)); dH[i].scale.setScalar(s1); dC[i].scale.setScalar(s1); dS[i].scale.setScalar(s2);
      dH[i].visible = dC[i].visible = ht > 0.02; dS[i].visible = st > 0.02; }
    // шлак по ленте
    const ah = q.ash ?? 1; ashD.forEach((m, i) => { const u = ((i / 8 + t * 0.12) % 1 + 1) % 1; m.visible = ah > 0.02; m.position.copy(ashBelt.userData.curve.getPointAt(u)).add(new THREE.Vector3(0, 0.5, 0)); });
    ashPile.scale.y = 0.6 + 0.4 * ah;
    rotors.forEach((g, i) => { g.rotation.z = t * 0.9 + i; });
    // корабль идёт к причалу
    const sp = q.ship ?? 1; ship.position.set(QX - 14, 0, lerp(-330, -30, sm(sp))); ship.rotation.y = 0;
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
