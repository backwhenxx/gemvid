// @ts-nocheck
// Мир «Пивной потоп» (14.12, «Разберём!»): Лондон, 17.10.1814, пивоварня Meux. 1 ед. = 4 м. Каркас — patoka.ts.
// Двор пивоварни: главный деревянный чан (6,7 м → H 1.75, R 2) из клёпок с железными обручами, два соседних чана,
// корпус пивоварни с трубой; задняя кирпичная стена двора (7,6 м → 1.9) выходит на New Street; через улицу —
// ряды домов (два средних рушатся), шпиль St Giles, вдали крыши Лондона и купол собора Св. Павла.
// q: t, hp (обруч соскальзывает 0..1), cut (разрез чана 0..1), lv (уровень пива 0..1), pr (стрелки давления 0..1),
//    b (разрыв 0..1), w (волна 0..1), tap (кран соседнего чана 0..1), wl (стена 0..1), hs (дома 0..1),
//    cl (пиво уходит 0..1), cv (бетонный чан растёт 0..1)
import * as THREE from 'three';
import {makeKit, hills, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 0.5;
const R = 1.8, H = 1.75, NS = 16, RM = 22, WX = -3.6, SX = -5.6;

export const T = {
  vat: [0.9, 1.6, 1.2], hoop: [0.3, 0.45, 1.7], beer: [0, 1.2, 1.2], vatA: [3.4, 1.5, -2.0], vatB: [6.2, 1.3, 1.6], tap: [6.2, 0.5, 2.2],
  wall: [WX, 1.6, -2.5], houses: [-7.6, 2.2, 0], church: [-22, 7.5, 8], dome: [26, 9, -70], brew: [-1, 2.6, -4.6], wave: [-5, 1.0, 2],
  street: [SX, 0.3, 6], site: [0, 0.4, 0.5],
};
export const CAMS = {
  yard: {pos: [4, 5, 13], look: [-1, 1.2, 0], fov: 42},
  street: {pos: [-5.0, 3.0, 16], look: [-4.2, 1.1, 0], fov: 46},
  vat: {pos: [2.8, 2.4, 7.6], look: [0, 1.0, 0.3], fov: 42},
  cut: {pos: [0.6, 2.0, 6.2], look: [0, 0.9, 0], fov: 42},
  hoop: {pos: [3.4, 1.7, 6.4], look: [0.3, 0.6, 1.0], fov: 40},
  neigh: {pos: [9.5, 3, 9], look: [5.2, 0.8, 0.8], fov: 44},
  burst: {pos: [4, 6, 11], look: [-0.5, 1.0, 0.5], fov: 44},
  wave: {pos: [-10.383, 5.8, 10.83], look: [-3.5, 0.8, 1], fov: 44}, // = конец ORBITS.mid
  houses: {pos: [-1.5, 5, 12], look: [-8.5, 1.4, 0.5], fov: 44},
  wide: {pos: [6, 11, 24], look: [-2, 0.6, 0], fov: 50},
  dome: {pos: [5, 7, 22], look: [10, 3, -40], fov: 46},
  site: {pos: [2, 4.8, 12], look: [-0.5, 0.8, 0], fov: 44},
  cover: {pos: [5, 6, 14], look: [-1.2, 1.2, 0.5], fov: 42},
};
export const ORBITS = {
  hook: {c: [-0.5, 1, 0], r: [15, 10], h: [8, 4.5], a: [-60, 35], fov: 42},
  mid: {c: [-3.5, 0.8, 1], r: [15, 12], h: [7, 5], a: [45, -35], fov: 44},
  fin: {c: [-0.5, 1, 0], r: [10, 15], h: [4.5, 8], a: [35, -60], fov: 42},
};

export function build(scene, sky) {
  const K = makeKit(scene, {cobble: '#8f877c', yard: '#9b8f7e', brick2: '#9c4f3b', brick3: '#7e4636', brick4: '#b0705a', brickY: '#c19a6b',
    cornice: '#e6dac2', iron: '#33373d', stave: '#9a6a3c', staveIn: '#6b4526', beer: '#3a2210', foam: '#e2c992', slate: '#56607a',
    steeple: '#ece6d8', domeS: '#d9d4c6', lead: '#7d8a8e', arP: '#e4572e', concrete: '#a7a8a3', stack: '#d8b24a'});
  const {add, box, cyl, tree, cloud, smoke} = K;
  const DS = {side: THREE.DoubleSide};

  // ── земля: двор (за стеной) и улицы; дальние холмы опущены ниже плоскости у шва
  { const g = new THREE.PlaneGeometry(160, 94, 1, 1); g.rotateX(-Math.PI / 2); add(g, 'yard', 0, 0, -5, {cast: false}); }
  { const g = new THREE.PlaneGeometry(3.2, 94, 1, 1); g.rotateX(-Math.PI / 2); add(g, 'cobble', SX, 0.04, -5, {cast: false}); }
  { const g = new THREE.PlaneGeometry(13, 7, 1, 1); g.rotateX(-Math.PI / 2); add(g, 'cobble', 2.8, 0.04, 6.5, {cast: false}); }
  const hf = (x, z) => -1.4 + 5 * sm((-z - 54) / 30) * (0.6 + 0.4 * Math.sin(x * 0.05 + 1)) + 0.5 * vnoise(x * 0.12, 0, z * 0.12);
  hills(K, 'hillMid', -52, -120, hf, 2.2);
  hills(K, 'hillFar', -118, -200, (x, z) => 6 + 10 * sm((-z - 118) / 60) * (0.55 + 0.45 * Math.sin(x * 0.04 + 2.5)) + vnoise(x * 0.08, 3, z * 0.08), 5);
  // дальний Лондон: крыши на склоне + купол собора Св. Павла
  { const r = rnd(9); for (let i = 0; i < 90; i++) { const x = lerp(-70, 70, r()), z = lerp(-44, -80, r()), w = 1.6 + r() * 1.6, h = 1.6 + r() * 1.8; if (Math.abs(x - 26) < 6 && z < -62) continue;
    const y0 = z < -54 ? hf(x, z) : 0; box(w, h, 1.8, ['brick', 'brick2', 'brick3', 'brickY'][i % 4], x, Math.max(0, y0) + h / 2 - 0.05, z, {r: 0.03, cast: false}); } }
  { const dx = 26, dz = -70, dy = Math.max(0, hf(dx, dz)); box(9, 3.2, 6, 'domeS', dx, dy + 1.6, dz, {r: 0.05}); cyl(3.0, 3.0, 2.2, 'domeS', dx, dy + 4.3, dz, {seg: 16});
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; cyl(0.12, 0.12, 2.0, 'cornice', dx + Math.cos(a) * 3.1, dy + 4.3, dz + Math.sin(a) * 3.1, {seg: 6}); }
    add(new THREE.SphereGeometry(2.8, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 'lead', dx, dy + 5.4, dz); cyl(0.4, 0.5, 1.4, 'domeS', dx, dy + 8.9, dz, {seg: 8});
    add(new THREE.ConeGeometry(0.3, 0.8, 8), 'steeple', dx, dy + 10, dz); box(0.12, 0.6, 0.12, 'stack', dx, dy + 10.6, dz, {r: 0.02});
    for (const s of [-1, 1]) { box(1.4, 4.8, 1.4, 'domeS', dx + s * 4, dy + 2.4, dz + 3.6, {r: 0.03}); add(new THREE.ConeGeometry(0.8, 1.6, 4), 'lead', dx + s * 4, dy + 5.6, dz + 3.6, {rot: [0, Math.PI / 4, 0]}); } }

  // ── корпус пивоварни за чанами: кирпич, окна, крыша, высокая труба с дымом
  const winM = K.M('glass', {emissive: 1, win: 1, ei: 0.9}); const WIN = [], FR = [];
  box(30, 2.8, 4.4, 'brick2', 0, 1.4, -6.8, {r: 0.03}); box(30.3, 0.16, 4.6, 'cornice', 0, 2.86, -6.8, {r: 0.02});
  { const sh = new THREE.Shape(); sh.moveTo(-2.3, 0); sh.lineTo(2.3, 0); sh.lineTo(0, 1.1); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, {depth: 30.2, bevelEnabled: false}); g.rotateY(Math.PI / 2); g.translate(-15.1, 2.95, -6.8); add(g, 'slate', 0, 0, 0); }
  for (let x = -14; x <= 14; x += 1.4) for (const y of [0.8, 1.9]) WIN.push([x, y, -4.55]);
  box(1.6, 1.2, 0.1, 'woodDark', 2.1, 0.6, -4.55, {r: 0.02}); box(1.6, 1.2, 0.1, 'woodDark', -9.8, 0.6, -4.55, {r: 0.02});
  cyl(0.55, 0.75, 8, 'brick3', 10, 4, -7.6, {seg: 12}); cyl(0.7, 0.7, 0.3, 'cornice', 10, 8.1, -7.6, {seg: 12});
  const chSmoke = smoke(10, 8.4, -7.6, 7, 1.0);
  // боковые стены двора
  box(0.3, 1.9, 8.2, 'brick3', 9.2, 0.95, -0.5, {r: 0.02});

  // ── чан: клёпки на шарнирах у основания (как лепестки бака), 5 обручей, крышка, пиво внутри
  const stM = K.M('stave', {}).clone(); stM.side = THREE.DoubleSide;
  cyl(R + 0.35, R + 0.4, 0.3, 'stone', 0, 0.15, 0, {seg: 32});
  const D = 2 * Math.PI / NS, piv = [], front = [];
  for (let i = 0; i < NS; i++) {
    const a = i * D + D / 2, gr = new THREE.Group(); gr.rotation.y = a; scene.add(gr);
    const pv = new THREE.Group(); pv.position.set(R, 0.3, 0); gr.add(pv); piv.push(pv);
    const g = new THREE.CylinderGeometry(R, R, H - 0.3, 3, 1, true, Math.PI / 2 - D / 2 + 0.004, D - 0.008); g.translate(-R, (H - 0.3) / 2, 0);
    const m = add(g, 'stave', 0, 0, 0, {parent: pv, material: stM});
    // ось клёпки смотрит на (cos a, -sin a) в XZ; «передние» — к камере (+z, т.е. sin a < 0)
    const fz = -Math.sin(a); if (fz > 0.55) front.push(m);
  }
  // обручи (верхние 4 неподвижны с клёпками; №2 снизу — соскальзывает)
  const hoopY = [0.42, 0.62, 0.95, 1.25, 1.52], hoops = [];
  hoopY.forEach((y, k) => { const tg = new THREE.TorusGeometry(R + 0.05, 0.045, 5, 40); tg.rotateX(Math.PI / 2); const m = add(tg, 'iron', 0, y, 0, {cast: false}); m.userData.y = y; hoops.push(m); });
  const slip = hoops[1];
  const lid = new THREE.Group(); lid.position.set(0, H + 0.01, 0); scene.add(lid);
  cyl(R + 0.06, R + 0.06, 0.08, 'woodDark', 0, 0.04, 0, {parent: lid, seg: 32}); box(0.9, 0.25, 0.6, 'woodDark', 0.4, 0.2, 0.2, {parent: lid, r: 0.03});
  // пиво внутри (видно в разрезе)
  const beerIn = new THREE.Group(); scene.add(beerIn);
  const bInM = new THREE.MeshStandardMaterial({color: '#3a2210', roughness: 0.35, side: THREE.DoubleSide});
  const bIn = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.06, R - 0.06, 1, 32, 1, false), bInM); bIn.position.y = 0.5; beerIn.add(bIn);
  const fTop = add(new THREE.CircleGeometry(R - 0.07, 32), 'foam', 0, 1.0, 0, {parent: beerIn, rot: [-Math.PI / 2, 0, 0], cast: false});
  // стрелки давления (в разрезе): внизу длиннее
  const arrowGeo = (len, w) => { const s = new THREE.Shape(), hw = w / 2, hl = w * 1.1; s.moveTo(0, -hw * 0.45); s.lineTo(len - hl, -hw * 0.45); s.lineTo(len - hl, -hw); s.lineTo(len, 0); s.lineTo(len - hl, hw); s.lineTo(len - hl, hw * 0.45); s.lineTo(0, hw * 0.45); s.closePath(); return new THREE.ShapeGeometry(s); };
  const arM = new THREE.MeshBasicMaterial({color: '#e4572e', transparent: true, opacity: 0.92, depthWrite: false, depthTest: false, side: THREE.DoubleSide});
  const arrows = []; for (const [y, L, sx] of [[0.45, 1.25, -1], [0.45, 1.25, 1], [0.85, 0.9, -1], [0.85, 0.9, 1], [1.2, 0.55, -1], [1.2, 0.55, 1]]) {
    const m = new THREE.Mesh(arrowGeo(L, 0.22), arM); m.position.set(sx * 0.35, y, R * 0.55); m.rotation.y = sx > 0 ? 0 : Math.PI; m.renderOrder = 9; m.userData = {sx, L}; scene.add(m); arrows.push(m); }

  // ── соседние чаны (целые, с обручами); у правого кран — его выбивает
  const vatN = (x, z, r, h) => { cyl(r, r, h, 'stave', x, h / 2 + 0.3, z, {seg: 24}); cyl(r + 0.3, r + 0.35, 0.3, 'stone', x, 0.15, z, {seg: 24});
    for (const y of [0.25, 0.45, 0.7, 0.92]) { const tg = new THREE.TorusGeometry(r + 0.04, 0.04, 5, 32); tg.rotateX(Math.PI / 2); add(tg, 'iron', x, 0.3 + y * h, z, {cast: false}); }
    cyl(r + 0.05, r + 0.05, 0.08, 'woodDark', x, h + 0.34, z, {seg: 24}); };
  vatN(3.4, -2.6, 1.2, 1.5); vatN(6.2, 0.8, 1.3, 1.4);
  const tap = new THREE.Group(); tap.position.set(6.2, 0.5, 0.8 + 1.32); scene.add(tap);
  cyl(0.07, 0.07, 0.3, 'metal', 0, 0, 0.15, {parent: tap, seg: 8, rot: [Math.PI / 2, 0, 0]}); box(0.06, 0.2, 0.06, 'metal', 0, 0.1, 0.25, {parent: tap, r: 0.01});
  const jetG = new THREE.IcosahedronGeometry(0.07, 0), jets = []; for (let i = 0; i < 26; i++) jets.push(add(jetG, 'beer', 0, 0, 0, {cast: false}));
  // бочки во дворе
  const cargo = []; { const r = rnd(55); for (let i = 0; i < 12; i++) { const x = lerp(-3.1, 4, r()), z = lerp(-1, 4.5, r()); if (Math.hypot(x, z) < 2.6 || (x > 4.4 && z < 3)) continue;
    const m = cyl(0.2, 0.2, 0.46, 'barrel', x, 0.23, z, {seg: 10}); m.userData = {x, z, y: 0.23, ry: r() * 3}; cargo.push(m); } }

  // ── задняя стена двора на New Street: блоки (центр рушится наружу)
  const wallB = []; { const nx = 16, ny = 3, L = 13.6, z0 = -4.5; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const z = z0 + (i + 0.5) * L / nx, y = (j + 0.5) * 1.9 / ny;
    const m = box(0.28, 1.9 / ny - 0.02, L / nx - 0.02, j % 2 ? 'brick3' : 'brick2', WX, y, z, {r: 0.02}); m.userData = {x: z, y, j, h: hash3(i, j, 4)}; wallB.push(m); } }

  // ── дома через улицу (Георгианские ряды): фасады с окнами, два средних — отдельными группами
  const G = new THREE.Group(); G.rotation.y = Math.PI / 2; scene.add(G);
  const row = (x0, x1, z0, z1, seed, faceZ, par = null) => { const r = rnd(seed); let x = x0;
    while (x < x1 - 0.8) { const w = Math.min(x1 - x, 1.6 + r() * 0.9), fl = 3 + Math.floor(r() * 2), h = fl * 0.8 + 0.3, cx = x + w / 2, cz = (z0 + z1) / 2, d = z1 - z0;
      const o = par ? {parent: par.g, r: 0.02} : {parent: G, r: 0.02}, ox = par ? par.x : 0, oz = par ? par.z : 0;
      box(w - 0.04, h, d, ['brick', 'brick2', 'brickY', 'brick4'][Math.floor(r() * 4)], cx - ox, h / 2, cz - oz, o);
      box(w + 0.04, 0.16, d + 0.2, 'cornice', cx - ox, h + 0.04, cz - oz, o);
      box(0.35, 0.6, 0.35, 'brick3', cx - ox + (r() - 0.5) * w * 0.6, h + 0.4, cz - oz + (r() - 0.5) * d * 0.5, o);
      const nw = Math.max(2, Math.floor(w / 0.55));
      for (const fz of faceZ) for (let f = 0; f < fl; f++) for (let k = 0; k < nw; k++) {
        const wx = x + (k + 0.5) * w / nw, wy = 0.55 + f * 0.8, wz = fz > 0 ? z1 + 0.05 : z0 - 0.05;
        if (par) { if (f === 0 && k === 0) box(0.34, 0.8, 0.06, 'door', wx - ox, 0.42, wz - oz, {parent: par.g, r: 0.01, cast: false}); else add(new THREE.BoxGeometry(0.3, 0.44, 0.06), 'glass', wx - ox, wy, wz - oz, {parent: par.g, material: winM, cast: false}); continue; }
        if (f === 0 && k === 0) { FR.push([wx, 0.42, wz]); continue; }
        WIN.push([wx, wy, wz]); }
      x += w; } };
  // локально: x вдоль улицы (мир −z), z = мир x; фасад к улице — локальная +z
  row(-40, -4.4, -11, -7.5, 3, [1, -1]); row(4.4, 40, -11, -7.5, 4, [1, -1]);
  row(-40, 40, -18, -14.5, 5, [1]); row(-30, 30, -27, -23.5, 7, [1]);
  const hGr = []; for (const [x0, x1, s] of [[-4.4, 0, 11], [0, 4.4, 12]]) { const g = new THREE.Group(), cx = (x0 + x1) / 2; g.position.set(cx, 0, -9.25); G.add(g); hGr.push(g); row(x0, x1, -11, -7.5, s, [1, -1], {g, x: cx, z: -9.25}); }
  // обломки на месте рухнувших домов (растут вместе с hs)
  const rub = []; { const r = rnd(77); for (let i = 0; i < 26; i++) { const m = add(K.blob(0.25 + r() * 0.3, 100 + i, 0.3, 1.5, 1, 0.6, 1, 0), ['brick2', 'brickY', 'brick3'][i % 3], lerp(-11.2, -7.3, r()), 0.05, lerp(-4.2, 4.2, r()), {cast: false}); m.userData.s = 0.6 + r() * 0.6; rub.push(m); } }
  // церковь St Giles: каменный корпус + белый ярусный шпиль
  { const cx = -22, cz = 8; box(3.2, 3.4, 3.2, 'stone', cx, 1.7, cz, {r: 0.03}); box(1.6, 5.2, 1.6, 'stone', cx, 2.6, cz - 0.4, {r: 0.02});
    box(1.3, 1.2, 1.3, 'steeple', cx, 5.8, cz - 0.4, {r: 0.02}); box(1.0, 1.0, 1.0, 'steeple', cx, 6.9, cz - 0.4, {r: 0.02}); box(0.75, 0.8, 0.75, 'steeple', cx, 7.8, cz - 0.4, {r: 0.02});
    add(new THREE.ConeGeometry(0.42, 2.6, 8), 'steeple', cx, 9.5, cz - 0.4); cyl(0.03, 0.03, 0.6, 'metal', cx, 11.1, cz - 0.4, {seg: 6}); }
  for (const [x, z, s] of [[12.5, 8, 42], [11.5, -2, 43]]) tree(x, 0, z, 2.0, 0.9, s, {});
  const lampM = K.M('lamp', {emissive: 1, win: 1, ei: 0.8});
  for (let z = -30; z <= 30; z += 7.5) { cyl(0.05, 0.07, 1.5, 'iron', SX - 1.75, 0.75, z + 1.5, {seg: 6}); add(new THREE.SphereGeometry(0.14, 10, 8), 'lamp', SX - 1.75, 1.6, z + 1.5, {material: lampM, cast: false}); }
  // бетонный чан «после» (растёт снизу)
  const conc = new THREE.Group(); scene.add(conc);
  cyl(R * 0.95, R * 0.95, H, 'concrete', 0, H / 2 + 0.3, 0, {parent: conc, seg: 32}); cyl(R * 0.98, R * 0.98, 0.1, 'iron', 0, H + 0.33, 0, {parent: conc, seg: 32});

  // ── поток пива: полярная сетка вокруг чана, сильнее к улице (+z); гребень — светлая пена (цвет вершин)
  const NR = 72, NA = 128, NV = (NR + 1) * (NA + 1), P = new Float32Array(NV * 3), C = new Float32Array(NV * 3), I = [];
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + 1, c = a + NA + 1, d = c + 1; I.push(a, c, b, b, c, d); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(P, 3)); fg.setAttribute('color', new THREE.BufferAttribute(C, 3)); fg.setIndex(I);
  const flM = new THREE.MeshStandardMaterial({color: '#ffffff', vertexColors: true, roughness: 0.3, metalness: 0.05});
  const cBeer = new THREE.Color('#3a2210'), cFoam = new THREE.Color('#e2c992'), cc = new THREE.Color();
  const flood = new THREE.Mesh(fg, flM); flood.receiveShadow = true; flood.renderOrder = 6; scene.add(flood);
  const rAt = (j) => RM * Math.pow(j / NR, 1.15);
  const dirF = (a) => lerp(0.4, 1, sm((-0.85 * Math.cos(a) - 0.4 * Math.sin(a) + 1) / 2));
  const front_ = (a, w) => R + (RM - R) * Math.pow(w, 0.75) * dirF(a) + 0.5 * (vnoise(Math.cos(a) * 3, Math.sin(a) * 3, 1) - 0.5) * sm(w * 3);
  let crestK = 0;
  const thick = (r, ang, w, t) => {
    crestK = 0; if (w <= 0) return 0;
    const rf = front_(ang, w);
    if (r > rf + 0.35) return 0;
    const core = (H - 0.2) * (1 - sm(w / 0.3)) * (r < R ? 1 : sm(1 - (r - R) / 1.2));
    const A = 1.15 * (1 - 0.7 * sm(w)) * sm(w / 0.1) * dirF(ang);
    const res = 0.16 + 0.2 * (1 - Math.min(1, r / Math.max(rf, 1e-3))) * (1 - 0.6 * w);
    const crest = A * Math.exp(-Math.pow((r - rf + 0.7) / 0.8, 2));
    const edge = sm((rf + 0.35 - r) / 0.5);
    const rip = 0.04 * Math.sin(r * 2.3 - t * 3 + ang * 5);
    crestK = crest / (res + crest + 1e-3);
    return Math.max(core, (res + crest + rip) * edge);
  };

  const clouds = [cloud(sky, -20, 30, -60, 2.6, 51), cloud(sky, 12, 34, -70, 3, 52), cloud(sky, 34, 30, -64, 2.2, 53), cloud(sky, -40, 28, -58, 2.4, 54)];
  { const g = new THREE.BoxGeometry(0.3, 0.44, 0.06), im = new THREE.InstancedMesh(g, winM, WIN.length), m4 = new THREE.Matrix4();
    WIN.forEach((p, i) => { m4.makeTranslation(p[0], p[1], p[2]); im.setMatrixAt(i, m4); }); im.frustumCulled = false; G.add(im);
    const g2 = new THREE.BoxGeometry(0.34, 0.8, 0.06), im2 = new THREE.InstancedMesh(g2, K.M('door'), FR.length);
    FR.forEach((p, i) => { m4.makeTranslation(p[0], p[1], p[2]); im2.setMatrixAt(i, m4); }); im2.frustumCulled = false; G.add(im2); }

  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.25 + 0.06 * i); });
    chSmoke(t, 1);
    const b = q.b ?? 0, rb = sm(b), cv = sm(q.cv ?? 0);
    // разрез: передние клёпки уезжают вниз (движущийся край), внутри — пиво и стрелки
    const cut = sm(q.cut ?? 0);
    front.forEach((m) => { m.scale.y = Math.max(0.001, 1 - cut); m.visible = cut < 0.995; });
    const lv = (q.lv ?? 0.9) * (1 - rb);
    beerIn.visible = (cut > 0.01 || b > 0) && lv > 0.02 && cv < 0.01; bIn.scale.y = Math.max(0.001, lv * (H - 0.4)); bIn.position.y = 0.3 + bIn.scale.y / 2; fTop.position.y = 0.31 + bIn.scale.y;
    const pr = sm(q.pr ?? 0) * (1 - rb);
    arrows.forEach((m, i) => { const s = Math.max(0.001, pr * (0.9 + 0.1 * Math.sin(t * 4 + i))); m.scale.set(s, s, 1); m.visible = pr > 0.02 && m.position.y < 0.3 + lv * (H - 0.4); });
    // обруч: соскальзывает, ложится на пол (до разрыва); при разрыве — все обручи расходятся и падают
    const hp = sm(q.hp ?? 0);
    hoops.forEach((m, k) => { const k2 = sm(b * 1.2 - 0.05 * k), y0 = m === slip ? lerp(m.userData.y, 0.34, hp) : m.userData.y;
      m.position.set(0.6 * k2 * Math.sin(k * 2.1), lerp(y0, 0.36 + 0.03 * k, k2), 0.8 * k2 * Math.cos(k * 1.7));
      m.scale.set(1 + 0.45 * k2, 1, 1 + 0.45 * k2); m.rotation.set(m === slip ? 0.06 * hp + 0.2 * k2 : 0.2 * k2 * Math.sin(k), 0, m === slip ? 0.04 * hp : 0.15 * k2 * Math.cos(k));
      m.position.y -= 0.9 * cv; m.visible = cv < 0.99; });
    piv.forEach((pv, i) => { const k = sm(b * (1.1 + 0.25 * hash3(i, 1, 2)) - 0.08 * hash3(i, 2, 3)), f = 0.55 + 0.9 * hash3(i, 5, 1);
      pv.rotation.z = -k * f * 1.45; pv.position.x = R + k * (0.4 + 1.6 * hash3(i, 3, 3)); pv.rotation.x = k * 0.25 * (hash3(i, 7, 7) - 0.5); pv.parent.position.y = -0.9 * cv; pv.visible = cv < 0.99; });
    lid.position.set(0.6 * rb, lerp(H + 0.01, 0.42, rb), 0.3 * rb); lid.rotation.set(0.3 * rb, 0, -0.25 * rb); lid.position.y -= 0.9 * cv; lid.visible = cv < 0.99;
    conc.scale.y = Math.max(0.001, cv); conc.visible = cv > 0.005;
    // кран соседнего чана вылетает, струя
    const tp = q.tap ?? 0, tk = sm(tp * 4);
    tap.position.set(6.2 + 0.4 * tk, lerp(0.5, 0.08, tk), 0.8 + 1.32 + 2.2 * tk); tap.rotation.set(2.5 * tk, 0, 1.2 * tk);
    jets.forEach((m, i) => { const u = (((t * 1.1 + i / 26) % 1) + 1) % 1, L = 2.6 * Math.min(1, tp * 2.5);
      m.position.set(6.2 + 0.1 * Math.sin(i), 0.5 + 0.15 * u * L - 0.5 * u * u * 0.9, 2.12 + u * L); m.visible = tp > 0.03 && tp < 0.97 && m.position.y > 0.03; });
    // поток
    const w = q.w ?? 0, cl = sm(q.cl ?? 0);
    flood.visible = w > 0.003 && cl < 0.995; const rc = (RM + 1) * (1 - cl);
    if (flood.visible) {
      for (let j = 0; j <= NR; j++) { const r = rAt(j); for (let i = 0; i <= NA; i++) { const a = (i / NA) * Math.PI * 2, x = Math.cos(a) * r, z = -Math.sin(a) * r, k = (j * (NA + 1) + i) * 3;
        const d = thick(r, a, w, t) * (cl > 0 ? sm((rc - r + 0.6 * (vnoise(Math.cos(a) * 2, Math.sin(a) * 2, 5) - 0.5)) / 0.6) : 1);
        P[k] = x; P[k + 1] = d > 0.03 ? d : -0.3; P[k + 2] = z;
        cc.copy(cBeer).lerp(cFoam, sm(crestK * 1.5 - 0.6) * 0.7 + 0.06 * vnoise(x * 2, t * 0.5, z * 2)); C[k] = cc.r; C[k + 1] = cc.g; C[k + 2] = cc.b; } }
      fg.attributes.position.needsUpdate = true; fg.attributes.color.needsUpdate = true; fg.computeVertexNormals(); fg.computeBoundingSphere();
    }
    // волна уносит бочки
    const rfz = (a) => front_(a, Math.max(0, w));
    cargo.forEach((m, i) => { const u = m.userData, r0 = Math.hypot(u.x, u.z), a0 = Math.atan2(-u.z, u.x), push = w > 0 ? Math.max(0, rfz(a0) - r0) * 0.6 : 0, k = r0 > 1e-3 ? push / r0 : 0;
      const x = u.x * (1 + k), z = u.z * (1 + k), d = thick(Math.hypot(x, z), Math.atan2(-z, x), w, t);
      m.position.set(x, push > 0 ? Math.max(u.y, d + 0.05) : u.y, z); m.rotation.set(push > 0 ? 1.2 + 0.5 * Math.sin(i + push) : 0, u.ry + push * 0.8, push > 0 ? 0.4 : 0); });
    // стена: центральные блоки валятся наружу (к улице), разлетаются
    const wl = q.wl ?? 0;
    wallB.forEach((m) => { const u = m.userData, cen = Math.max(0, 1 - Math.abs(u.x - 0.3) / 4.6), k = sm(wl * 1.3 - (1 - cen) * 0.3 - 0.1 * u.h) * (cen > 0.05 ? 1 : 0), dist = (1.2 + 2.4 * u.h + u.j * 0.8) * k;
      m.position.set(WX - dist, lerp(u.y, 0.12 + 0.05 * u.j, k), u.x * (1 + 0.15 * k)); m.rotation.set(0.4 * k * (u.h - 0.5), 0.5 * k * (u.h - 0.5), 1.3 * k * (0.6 + u.h)); });
    // дома оседают
    const hs = q.hs ?? 0;
    hGr.forEach((g, i) => { const k = sm(hs * 1.15 - 0.15 * i); g.scale.y = Math.max(0.06, 1 - 0.9 * k); g.rotation.z = (i ? -1 : 1) * 0.12 * k; g.rotation.x = -0.08 * k; g.position.y = -0.02 * k; });
    rub.forEach((m, i) => { const s = sm(hs * 1.2 - 0.2 - 0.01 * i) * m.userData.s; m.scale.setScalar(Math.max(0.001, s)); m.visible = s > 0.01; });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
