// @ts-nocheck
// Мир «Англо-занзибарская война» (11.12, «Энциклопедия!»): Занзибар, 27.08.1896, 9:00–9:40. Каркас — как patoka.ts.
// Берег (z меньше 0): деревянный дворец султана с верандами, башней и флагштоком, белый дом с часовой башней, Каменный город,
// пальмы, береговые пушки. Гавань (z больше 0): яхта «Глазго» (весь флот султана) и 5 британских кораблей.
// q: t, fl (подъём флага 0..1), sh (корабли входят 0..1), fire (залпы 0..1), gun (береговые пушки стреляют 0..1),
//    bn (пожар дворца 0..1), dm (разрушение 0..1), gs (тонет «Глазго» 0..1), gf (выстрел «Глазго» 0..1),
//    ff (флагшток падает 0..1), clk (минуты после 8:00: 58 = 8:58, 100 = 9:40)
import * as THREE from 'three';
import {makeKit, hills, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 0.5;
const WY = -0.45;

export const T = {
  palace: [-2.5, 2.4, -2.4], flag: [0.9, 8.2, -4.5], clock: [11, 6.4, -2.9], glasgow: [-4, 1.2, 6], masts: [-4, 3.6, 6],
  ships: [3, 2.2, 22], ship1: [-7, 2.2, 20], guns: [-5.2, 0.6, -0.9], town: [-18, 3.5, -20], fire: [0, 3.6, -3],
};
export const CAMS = {
  wide: {pos: [10, 11, 32], look: [1, 1.8, -3], fov: 46},
  palace: {pos: [4, 4.5, 11], look: [0, 2.6, -3.5], fov: 44},
  harbor: {pos: [-30, 10, 36], look: [2, 1, 12], fov: 46},
  yacht: {pos: [-0.5, 2.8, 12.5], look: [-4, 1.1, 6], fov: 42},
  clock: {pos: [13.5, 6.8, 5.5], look: [11, 6.2, -3], fov: 36},
  fire: {pos: [16, 7.5, 34], look: [0, 2.2, -3], fov: 40},
  burn: {pos: [-10, 6, 3.5], look: [0, 2.6, -3.5], fov: 44},
  both: {pos: [5.5, 6.5, 13], look: [5, 5.2, -4], fov: 46},
  ruins: {pos: [12, 9.5, 24], look: [1, 1.6, -2], fov: 46},
  cover: {pos: [9, 8, 22], look: [0, 2.6, -2], fov: 44},
};
export const ORBITS = {
  hook: {c: [0, 2.5, 2], r: [32, 20], h: [12, 6], a: [-70, 25], fov: 44},
  mid: {c: [-4, 0.8, 6], r: [16, 11], h: [6, 4], a: [45, -40], fov: 44},
  fin: {c: [0, 2.5, 2], r: [20, 32], h: [6, 12], a: [25, -70], fov: 44},
};

export function build(scene, sky) {
  const K = makeKit(scene, {sand: '#ead7ae', palW: '#f1e2bc', char: '#4e4038', wonW: '#fbf7ee', roofR: '#b9573f', shutter: '#3f8a6e',
    hullB: '#2f343b', upW: '#f4f1e8', buff: '#d8b47a', yachtW: '#fbfaf5', gold: '#d8b24a', flagR: '#c8322b', palmLeaf: '#4f9a58',
    ember: '#ffb050', hot: '#ff7a30', shell: '#3a3a40', flash: '#ffd27a', iron: '#3f4650', townA: '#efe4cf', townB: '#e6d2b4', townC: '#f6efe2'});
  const {add, box, cyl, tube, cloud, blob, smoke} = K;

  // ── земля, набережная, вода, холмы
  { const g = new THREE.PlaneGeometry(220, 70); g.rotateX(-Math.PI / 2); add(g, 'sand', 0, 0, -35, {cast: false}); }
  box(220, 1.0, 0.6, 'stone', 0, -0.52, -0.3, {r: 0.04, cast: false});
  const wM = K.M('water', {water: 1, opacity: 0.9, smooth: true});
  { const g = new THREE.PlaneGeometry(400, 240); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, wM); m.position.set(0, WY, 120); m.renderOrder = 5; scene.add(m); }
  { const g = new THREE.PlaneGeometry(400, 240); g.rotateX(-Math.PI / 2); add(g, 'sand', 0, -4.6, 120, {cast: false}); } // дно
  const hf = (x, z) => 1 + 6 * sm((-z - 60) / 30) * (0.6 + 0.4 * Math.sin(x * 0.05 + 1)) + 0.8 * vnoise(x * 0.1, 0, z * 0.1);
  hills(K, 'hillMid', -58, -120, hf, 2.4);
  hills(K, 'hillFar', -118, -200, (x, z) => 6 + 10 * sm((-z - 118) / 60) * (0.55 + 0.45 * Math.sin(x * 0.04 + 2.5)) + vnoise(x * 0.08, 3, z * 0.08), 5);

  // ── Каменный город: сетка участков, дома не пересекаются
  const winM = K.M('glass', {emissive: 1, win: 1, ei: 0.5}); const WIN = [];
  { const r = rnd(11);
    for (let gx = -40; gx <= 40; gx += 4.2) for (let gz = -13; gz >= -52; gz -= 4.4) {
      if (r() < 0.12) continue;
      if (Math.hypot(gx + 14, gz + 16.5) < 3.4) continue;
      const w = 2.4 + r() * 1.3, d = 2.6 + r() * 1.2, h = 1.8 + r() * 2.6 + (gz > -20 ? 0 : 0.6), x = gx + (r() - 0.5) * 0.4, z = gz + (r() - 0.5) * 0.4;
      box(w, h, d, ['townA', 'townB', 'townC', 'wall'][Math.floor(r() * 4)], x, h / 2, z, {r: 0.03});
      box(w + 0.16, 0.14, d + 0.16, 'concrete', x, h + 0.07, z, {r: 0.02, cast: false});
      const fl = Math.max(1, Math.floor(h / 1.2));
      for (let f = 0; f < fl; f++) for (let k = 0; k < 2; k++) WIN.push([x - w / 4 + k * w / 2, 0.8 + f * 1.15, z + d / 2 + 0.06]);
    }
    // минарет и купол
    cyl(0.45, 0.55, 7, 'townC', -14, 3.5, -16.5, {seg: 8}); cyl(0.65, 0.65, 0.25, 'concrete', -14, 5.8, -16.5, {seg: 8});
    add(new THREE.ConeGeometry(0.5, 1.2, 8), 'roofR', -14, 7.6, -16.5);
  }
  { const g = new THREE.BoxGeometry(0.34, 0.5, 0.06), im = new THREE.InstancedMesh(g, K.M('shutter'), WIN.length), m4 = new THREE.Matrix4();
    WIN.forEach((p, i) => { m4.makeTranslation(p[0], p[1], p[2]); im.setMatrixAt(i, m4); }); im.frustumCulled = false; scene.add(im); }

  // ── пальмы
  const palm = (x, z, h, a) => { const dx = Math.cos(a) * 0.4, dz = Math.sin(a) * 0.2;
    tube([[x, 0, z], [x + dx * 0.3, h * 0.5, z + dz * 0.3], [x + dx, h, z + dz]], 0.1, 'trunk', {n: 10, rs: 6});
    for (let i = 0; i < 7; i++) { const b = i / 7 * Math.PI * 2 + a; const lf = box(1.5, 0.05, 0.4, 'palmLeaf', x + dx + Math.cos(b) * 0.7, h - 0.2, z + dz + Math.sin(b) * 0.7, {r: 0.02}); lf.rotation.set(0, -b, -0.45); } };
  { const r = rnd(21); for (const x of [-26, -22, -18.5, -14, -9.5, 17.5, 21, 25, 29]) palm(x + r(), -1.6 - r() * 1.2, 2.6 + r() * 1.4, r() * 6); }

  // ── дворец султана (дерево): корпус, двухъярусная веранда с колоннами, кровля, башня, флагшток
  const palM = K.M('palW').clone(); const cPal = palM.color.clone(), cChar = new THREE.Color('#4e4038');
  const PZ = -4.5;
  add(K.rbox(10, 2.8, 4, 0.03), 'palW', 0, 1.4, PZ, {material: palM});
  for (const y of [0.12, 1.45]) box(10.4, 0.12, 1.4, 'woodDark', 0, y, -1.85, {r: 0.02});
  for (let x = -4.95; x <= 4.96; x += 1.1) cyl(0.08, 0.08, 2.9, 'wood', x, 1.45, -1.25, {seg: 6});
  box(10.4, 0.08, 0.08, 'wood', 0, 2.0, -1.2, {r: 0.01});
  for (let x = -4.4; x <= 4.41; x += 1.1) for (const y of [0.75, 2.1]) box(0.42, 0.62, 0.2, 'shutter', x, y, -2.42, {r: 0.02, cast: false});
  const top = new THREE.Group(); top.position.set(0, 2.9, PZ); scene.add(top);
  box(11, 0.2, 6.4, 'roofR', 0, 0.0, 1.1, {parent: top, r: 0.03});
  box(8.6, 0.5, 4.2, 'roofR', 0, 0.35, 0.3, {parent: top, r: 0.05});
  box(2.0, 2.4, 2.0, 'palW', 0.9, 1.8, 0, {parent: top, r: 0.03, material: palM});
  for (const s of [-1, 1]) box(0.5, 0.7, 0.2, 'shutter', 0.9 + s * 0.45, 2.0, 1.02, {parent: top, r: 0.02, cast: false});
  box(2.4, 0.18, 2.4, 'roofR', 0.9, 3.08, 0, {parent: top, r: 0.03});
  const pole = new THREE.Group(); pole.position.set(0.9, 3.17, 0); top.add(pole);
  cyl(0.05, 0.07, 3.2, 'woodDark', 0, 1.6, 0, {parent: pole, seg: 6});
  add(new THREE.SphereGeometry(0.1, 8, 6), 'gold', 0, 3.25, 0, {parent: pole});
  const FW = 1.5, FH = 0.95, fGeo = new THREE.PlaneGeometry(FW, FH, 16, 6); fGeo.translate(FW / 2 + 0.06, -FH / 2, 0);
  const fBase = fGeo.attributes.position.array.slice();
  const flag = new THREE.Mesh(fGeo, new THREE.MeshStandardMaterial({color: '#c8322b', side: THREE.DoubleSide, roughness: 0.9})); flag.castShadow = true; pole.add(flag);
  // береговые пушки
  const guns = [];
  for (const x of [-6.5, -4, 5.5]) { const g = new THREE.Group(); g.position.set(x, 0, -0.9); scene.add(g);
    const b = cyl(0.12, 0.16, 1.3, 'iron', 0, 0.42, 0.25, {parent: g, seg: 8}); b.rotation.x = Math.PI / 2 - 0.15;
    for (const s of [-1, 1]) { const w = cyl(0.25, 0.25, 0.08, 'woodDark', s * 0.22, 0.25, 0, {parent: g, seg: 10}); w.rotation.z = Math.PI / 2; }
    const pf = add(blob(0.35, 70 + x, 0.2, 1.6), 'smoke', 0, 0.55, 1.2, {parent: g, cast: false}); guns.push(pf); }

  // ── белый дом с часовой башней
  const HX = 11, HZ = -6.5;
  box(7, 4.2, 6, 'wonW', HX, 2.1, HZ, {r: 0.03});
  for (const y of [0.1, 1.45, 2.8]) box(7.4, 0.12, 1.2, 'concrete', HX, y, HZ + 3.55, {r: 0.02});
  for (let x = -3.5; x <= 3.51; x += 0.7) cyl(0.08, 0.08, 4.2, 'wonW', HX + x, 2.1, HZ + 4.05, {seg: 6});
  box(7.6, 0.22, 7.2, 'concrete', HX, 4.31, HZ + 0.5, {r: 0.03});
  box(1.7, 3.2, 1.7, 'wonW', HX, 6.0, -3.8, {r: 0.03});
  add(new THREE.ConeGeometry(1.35, 1.2, 4), 'roofR', HX, 8.2, -3.8, {rot: [0, Math.PI / 4, 0]});
  { const c = cyl(0.62, 0.62, 0.12, 'white', HX, 6.4, -2.9, {seg: 24}); c.rotation.x = Math.PI / 2;
    const rim = cyl(0.7, 0.7, 0.08, 'dark', HX, 6.4, -2.92, {seg: 24}); rim.rotation.x = Math.PI / 2;
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; box(0.05, k % 3 ? 0.06 : 0.12, 0.03, 'dark', HX + Math.sin(a) * 0.52, 6.4 + Math.cos(a) * 0.52, -2.82, {r: 0.005, cast: false, rot: [0, 0, -a]}); } }
  const hand = (len, w) => { const g = new THREE.Group(); g.position.set(HX, 6.4, -2.78); scene.add(g); const m = box(w, len, 0.03, 'dark', 0, len / 2 - 0.06, 0, {parent: g, r: 0.005, cast: false}); return g; };
  const hMin = hand(0.5, 0.05), hHour = hand(0.32, 0.08);

  // ── корабль: корпус-выдавливание, надстройка, трубы, мачты
  const mkShip = (L, B, hull, up, stacks, masts, o = {}) => {
    const g = new THREE.Group(); scene.add(g);
    const sh = new THREE.Shape(); sh.moveTo(-L / 2, 0.2); sh.lineTo(L / 2 - 0.6, 0.2); sh.lineTo(L / 2 + 0.3, 1.3); sh.lineTo(-L / 2 - 0.2, 1.3); sh.closePath();
    const eg = new THREE.ExtrudeGeometry(sh, {depth: B, bevelEnabled: false}); eg.translate(0, -0.6, -B / 2); add(eg, hull, 0, 0, 0, {parent: g});
    box(L - 0.6, 0.18, B + 0.04, o.band || 'red', -0.3, 0.0, 0, {parent: g, r: 0.02});
    box(L * 0.95, 0.08, B * 0.92, 'wood', 0, 0.74, 0, {parent: g, r: 0.02});
    box(L * 0.32, 0.7, B * 0.7, up, -L * 0.05, 1.12, 0, {parent: g, r: 0.04});
    const tops = [];
    stacks.forEach((sx) => { cyl(0.22, 0.25, 1.5, o.stack || 'buff', sx * L, 1.9, 0, {parent: g, seg: 10}); tops.push(sx * L); });
    masts.forEach((mx) => { cyl(0.05, 0.07, o.mh || 3.4, 'woodDark', mx * L, 0.75 + (o.mh || 3.4) / 2, 0, {parent: g, seg: 6}); box(0.05, 0.05, B * 0.8, 'woodDark', mx * L, 0.75 + (o.mh || 3.4) * 0.75, 0, {parent: g, r: 0.01}); });
    if (o.guns) for (const s of [-1, 1]) for (let k = 0; k < o.guns; k++) { const gb = cyl(0.06, 0.07, 0.7, 'iron', -L * 0.3 + k * L * 0.25, 0.95, s * (B / 2 + 0.25), {parent: g, seg: 6}); gb.rotation.x = Math.PI / 2; }
    g.userData = {L, B, tops}; return g;
  };
  // «Глазго» — белая королевская яхта
  const GX = -4, GZ = 6;
  const yacht = mkShip(6, 1.3, 'yachtW', 'yachtW', [0.02], [-0.3, 0.33], {band: 'gold', stack: 'buff', mh: 3.6, guns: 2});
  yacht.position.set(GX, WY, GZ); yacht.rotation.y = 0.25;
  const cDeep = new THREE.Color('#2c6a92'), yMats = []; yacht.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); yMats.push([o.material, o.material.color.clone()]); } });
  const yFlash = add(blob(0.3, 81, 0.2, 1.6), 'flash', 0, 0, 0, {cast: false, mat: {emissive: 1, ei: 1.4}});
  const yFire = smoke(GX + 0.2, WY + 2.7, GZ, 5, 0.6);
  // британская эскадра
  const FIN = [[-18, 16, 0.12, 12], [-6, 19, 0.02, 9], [5, 20, -0.02, 10], [16, 18, -0.08, 9], [26, 14, -0.2, 8]];
  const fleet = FIN.map(([x, z, ry, L], i) => { const s = mkShip(L, 1.5 + L * 0.06, 'hullB', 'upW', i === 0 ? [-0.08, 0.12] : [0.05], [-0.32, 0.3], {band: 'red', guns: 3, mh: 3.0 + L * 0.1});
    s.userData.fin = [x, z, ry]; return s; });
  const fSmoke = FIN.map(([x, z, , L], i) => smoke(x + (i === 0 ? -0.7 : 0.4), WY + 2.8, z, 5, 0.7));
  const flashes = fleet.map((_, i) => add(blob(0.32, 90 + i, 0.2, 1.6), 'flash', 0, 0, 0, {cast: false, mat: {emissive: 1, ei: 1.5}}));
  const puffs = fleet.map((_, i) => add(blob(0.5, 95 + i, 0.2, 1.6), 'smoke', 0, 0, 0, {cast: false}));
  const shellG = new THREE.IcosahedronGeometry(0.1, 0), shells = [];
  fleet.forEach((_, i) => { for (let k = 0; k < 3; k++) { const m = add(shellG, 'ember', 0, 0, 0, {cast: false, mat: {emissive: 1, ei: 1.3}}); m.userData = {i, k, tx: -4 + hash3(i, k, 1) * 8, tz: -3.5 - hash3(i, k, 2) * 2}; shells.push(m); } });

  // ── пожар дворца
  const flames = []; for (let i = 0; i < 11; i++) { const x = -4.6 + i * 0.92 + (hash3(i, 1, 1) - 0.5) * 0.4, y = 2.9 + hash3(i, 3, 3) * 0.5, z = PZ + (hash3(i, 2, 2) - 0.3) * 3;
    const m = add(blob(0.42, 30 + i, 0.25, 1.4, 0.9, 1.7, 0.9), i % 3 ? 'hot' : 'ember', x, y, z, {cast: false, mat: {emissive: 1, ei: 1.3}}); m.userData = {y, ph: i * 1.7}; flames.push(m); }
  const pSmoke = [smoke(-3, 3.6, PZ, 7, 1.6), smoke(1.5, 3.8, PZ - 0.5, 7, 1.9), smoke(4, 3.4, PZ + 0.5, 6, 1.4)];

  const clouds = [cloud(sky, -24, 30, -70, 2.6, 51), cloud(sky, 10, 34, -78, 3, 52), cloud(sky, 34, 30, -66, 2.2, 53), cloud(sky, -46, 28, -62, 2.4, 54)];
  const UP = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3();

  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.25 + 0.06 * i); });
    // часы
    const clk = q.clk ?? 58; hMin.rotation.z = -clk / 60 * Math.PI * 2; hHour.rotation.z = -(8 + clk / 60) / 12 * Math.PI * 2;
    // флаг: подъём и волна
    const fl = sm(q.fl ?? 1), p = fGeo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x0 = fBase[i * 3], y0 = fBase[i * 3 + 1], u = x0 / FW, w = Math.sin(u * 6.5 - t * 2.6) * 0.6 + Math.sin(u * 3.7 - t * 1.7 + y0) * 0.4;
      p.setXYZ(i, x0, y0 - 0.04 * u * u, FW * 0.1 * u * w); }
    p.needsUpdate = true; fGeo.computeVertexNormals();
    flag.position.y = lerp(0.95, 3.15, fl); flag.visible = (q.fl ?? 1) > 0.01;
    // флагшток падает
    const ff = sm(q.ff ?? 0); pole.rotation.z = -1.75 * ff * ff; pole.position.x = 0.9 + 0.3 * ff;
    // корабли входят
    const sh = q.sh ?? 1;
    fleet.forEach((s, i) => { const [x, z, ry] = s.userData.fin, e = sm(sh * 1.25 - i * 0.06);
      s.position.set(x - 38 * (1 - e), WY, z + 10 * (1 - e)); s.rotation.y = ry + 0.25 * (1 - e); s.visible = e > 0.001; });
    const shOn = sm((sh - 0.85) * 6.6); fSmoke.forEach((f, i) => f(t + i * 0.7, shOn));
    // залпы
    const fire = q.fire ?? 0;
    fleet.forEach((s, i) => { const u = ((t * 0.55 + i * 0.37) % 1 + 1) % 1, [x, z] = s.userData.fin;
      flashes[i].position.set(x + 0.5, WY + 1.1, z - 1.3); flashes[i].scale.setScalar(Math.max(0.001, (1 - u / 0.12) * 1.4)); flashes[i].visible = fire > 0.05 && u < 0.12;
      puffs[i].position.set(x + 0.5 + u * 1.2, WY + 1.2 + u * 1.6, z - 1.6 - u * 0.6); puffs[i].scale.setScalar(0.5 + u * 2.4); puffs[i].visible = fire > 0.05 && u < 0.85; });
    shells.forEach((m) => { const {i, k, tx, tz} = m.userData, [x, z] = fleet[i].userData.fin, u = ((t * 0.55 + i * 0.37 + k / 3) % 1 + 1) % 1, v = u / 0.75;
      m.position.set(lerp(x + 0.5, tx, v), lerp(WY + 1.2, 2.6, v) + 7 * v * (1 - v), lerp(z - 1.3, tz, v)); m.visible = fire > 0.05 && v > 0.04 && v < 0.98; });
    // береговые пушки
    const gun = q.gun ?? 0; guns.forEach((m, i) => { const u = ((t * 0.7 + i * 0.41) % 1 + 1) % 1; m.scale.setScalar(0.4 + u * 1.8); m.position.y = 0.55 + u * 1.2; m.visible = gun > 0.05 && u < 0.8; });
    // пожар и разрушение
    const bn = q.bn ?? 0, dm = sm(q.dm ?? 0);
    palM.color.copy(cPal).lerp(cChar, sm(bn) * 0.75);
    top.position.y = 2.9 - 0.9 * dm; top.rotation.z = 0.07 * dm; top.rotation.x = -0.05 * dm;
    flames.forEach((m) => { const u = m.userData, s = Math.max(0.001, sm(bn * 1.3) * (0.85 + 0.15 * Math.sin(t * 2.2 + u.ph)) * (1 - 0.5 * sm(q.out ?? 0))); m.scale.set(s, s * (0.9 + 0.2 * Math.sin(t * 1.7 + u.ph)), s); m.position.y = u.y - 0.9 * dm + 0.55 * s; m.visible = bn > 0.02; });
    pSmoke.forEach((f, i) => f(t + i, sm(bn * 1.5)));
    // «Глазго»: выстрел и затопление
    const gs = sm(q.gs ?? 0), gf = q.gf ?? 0;
    yacht.position.y = WY - 2.9 * gs; yMats.forEach(([m, c]) => m.color.copy(c).lerp(cDeep, sm(gs * 1.4))); yacht.rotation.z = 0.22 * gs; yacht.rotation.x = 0.12 * gs;
    yFire(t, 1 - gs);
    const ug = ((t * 0.8) % 1 + 1) % 1; tmp.set(1.0, 0.95, 0.95).applyAxisAngle(UP, yacht.rotation.y).add(yacht.position);
    yFlash.position.copy(tmp); yFlash.scale.setScalar(Math.max(0.001, (1 - ug / 0.15) * 1.2)); yFlash.visible = gf > 0.05 && gs < 0.3 && ug < 0.15;
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
