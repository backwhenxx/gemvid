// @ts-nocheck
// Мир «Ситикорп» (17.12, «Энциклопедия!»): небоскрёб на 4 ногах посередине сторон, Нью-Йорк. 1 ед. = 4 м (как shar.ts).
// Башня 12 × 12, ноги 1,8 × 1,8 высотой HS (35 м), низ корпуса на HS, верх стен HT, скошенная крыша до 70.
// Передний фасад (+z) — «рентген»: при xray стекло тает, видны V-раскосы (6 ярусов) и узлы-стыки. Под углом (−x,+z) — церковь.
// q: t, amp (раскачка 0..1), wind (ветер), wdir (0 — в лоб, 1 — наискосок в угол), xray (фасад прозрачный), xtop (крыша прозрачная),
//    hlS (подсветка ног), hlB (раскосы жёлтым), hlJ (стыки жёлтым), red (стыки краснеют — болты), weld (0..1 доля стыков с плитами),
//    spark (искры сварки), tmd (груз 400 т качается против), off (груз без тока: стоит, лампа гаснет), storm (тучи урагана 0..1 подход,
//    1..2 — уходят вправо в океан), hlC (церковь подсвечена)
import * as THREE from 'three';
import {makeKit, hills, rnd, sm, lerp, hash3, vnoise} from '../kit';

export const NEAR = 1.2;
export function S(x, z) { return 0; }
const HW = 6, HS = 8.75, HT = 60, HR = 70, SW = 1.8, SX = HW - 0.9; // полуширина, ноги, верх стен, конёк, нога, центр ноги
const TIERS = 5, TH = (HT - 6.4 - HS) / TIERS; // ярусы раскосов
const TP = 4.2;
export const T = {
  tower: [0, 40, HW], stilt: [0, 4.5, SX + 0.9], church: [-3.4, 4.2, 4.6], corner: [-HW + 0.6, HS + 0.4, HW - 0.6], brace: [-3, HS + TH * 2.5, HW - 0.4],
  joint: [-3, HS + TH * 1.5, HW - 0.2], apex: [0, HS + TH, HW - 0.2], top: [0, HT + 3, 2], tmd: [0, HT - 4, 3.4], roof: [2, HR - 3, 0], city: [-40, 20, -60],
  chrysler: [16, 66, -120], storm: [70, 70, -150],
};
export const CAMS = {
  city: {pos: [46, 34, 150], look: [0, 36, 0], fov: 42},
  city2: {pos: [20, 40, 132], look: [0, 38, 0], fov: 42},
  base: {pos: [-26, 6, 40], look: [-1, 8, 0], fov: 42},
  base2: {pos: [-14, 3.5, 26], look: [-2, 7, 0], fov: 42},
  church: {pos: [-15, 3, 20], look: [-3.5, 5.5, 3], fov: 42},
  face: {pos: [6, 34, 74], look: [0, 34, 0], fov: 42},
  faceLo: {pos: [8, 20, 40], look: [0, 21, 2], fov: 42},
  joint: {pos: [3, 22, 24], look: [-1.5, 20.5, 5], fov: 42},
  diag: {pos: [70, 36, 70], look: [0, 36, 0], fov: 42},
  top: {pos: [8, 59, 32], look: [0, HT - 4.5, 2], fov: 42},
  topW: {pos: [16, 58, 52], look: [0, HT - 4, 0], fov: 42},
  night: {pos: [6, 22, 40], look: [-1, 20, 4], fov: 42},
  storm: {pos: [-40, 30, 120], look: [30, 50, -60], fov: 44},
  wide: {pos: [-50, 40, 140], look: [0, 36, 0], fov: 42},
  diag2: {pos: [40, 44, 80], look: [0, 38, 0], fov: 42},
  storm2: {pos: [-46, 34, 130], look: [10, 44, -40], fov: 44},
};
export const ORBITS = {
  hook: {c: [0, 36, 0], r: [120, 96], h: [-14, 0], a: [-75, -15], fov: 42},
  mid: {c: [0, 34, 0], r: [96, 84], h: [4, 0], a: [30, 75], fov: 42},
  fin: {c: [0, 36, 0], r: [96, 120], h: [0, -14], a: [-15, -75], fov: 42},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 170; scene.fog.far = 600; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -90; c.right = 90; c.top = 90; c.bottom = -90; c.far = 500; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, {alu: '#dfe2e0', glassT: '#9fb4c2', concreteC: '#c4bdb1', granite: '#9c948c', steel: '#7d8792', brace: '#b8603e', joint: '#5f6670', plate: '#3e454e',
    pave: '#c8c2b6', asphalt: '#5f6168', grassP: '#8fb65e', backing: '#6f8494', tmdC: '#b3aea4', spring: '#3a3d44', yellow: '#f2c230', red: '#d8432f', spark: '#ffb347',
    taxi: '#f2c230', storm: '#474d59', roofT: '#8d8a86', bldA: '#d8cfc0', bldB: '#b9bcc2', bldC: '#c9a487', bldD: '#8f7f78', chrys: '#c9ccd0', lampG: '#7cff9a'});
  const {add, box, cyl, tree, cloud, M} = K;

  // ── земля, улицы (Лексингтон-авеню спереди, 53-я сбоку)
  { const g = new THREE.PlaneGeometry(800, 760); g.rotateX(-Math.PI / 2); g.translate(0, 0, -160); add(g, 'pave', 0, 0, 0, {cast: false}); }
  box(4, 0.1, 360, 'asphalt', 13, 0.08, -60, {r: 0.02, cast: false}); box(4, 0.1, 360, 'asphalt', -13, 0.09, -60, {r: 0.02, cast: false});
  box(400, 0.1, 4, 'asphalt', 0, 0.1, 13, {r: 0.02, cast: false}); box(400, 0.1, 4, 'asphalt', 0, 0.11, -13, {r: 0.02, cast: false});
  for (let i = -8; i <= 8; i++) if (i !== 0) { box(4, 0.1, 360, 'asphalt', i * 30 + 13, 0.08, -60, {r: 0.02, cast: false}); }
  box(7, 0.12, 6, 'grassP', 5.5, 0.14, 8.2, {r: 0.02, cast: false});
  { const r = rnd(5); for (let i = 0; i < 7; i++) tree(2.5 + i * 1.1, 0.2, 10.4 + r() * 0.4, 0.9 + r() * 0.3, 0.7, 100 + i); }
  for (const x of [-9, -5, 7, 9]) tree(x, 0.2, 15.6, 0.9, 0.7, 200 + x);

  // ── церковь в углу под башней: гранит, скошенная крыша, узкое окно и крест
  const ch = new THREE.Group(); ch.position.set(-3.4, 0, 3.6); scene.add(ch);
  { const s = new THREE.Shape(); s.moveTo(-2.3, 0); s.lineTo(2.3, 0); s.lineTo(2.3, 3.0); s.lineTo(-2.3, 5.4); s.lineTo(-2.3, 0);
    const g = new THREE.ExtrudeGeometry(s, {depth: 4.4, bevelEnabled: false}); g.translate(0, 0.02, -2.2); add(g, 'granite', 0, 0, 0, {parent: ch}); }
  box(0.5, 3.4, 0.1, 'glassT', -1.2, 2.2, 2.28, {parent: ch, r: 0.01, cast: false, mat: {emissive: 1, win: 1, ei: 0.7}});
  box(1.4, 1.6, 0.1, 'glassT', 1.0, 0.9, 2.28, {parent: ch, r: 0.01, cast: false, mat: {emissive: 1, win: 1, ei: 0.5}});
  box(0.12, 1.0, 0.12, 'plate', -1.8, 5.65, 1.6, {parent: ch, r: 0.01}); box(0.55, 0.12, 0.12, 'plate', -1.8, 5.85, 1.6, {parent: ch, r: 0.01});
  const chM = K.M('granite'), chBase = chM.color.clone();

  // ── башня (качается вокруг земли)
  const tw = new THREE.Group(); scene.add(tw);
  const winTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#e4e6e4'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#8fa6b6'; g.fillRect(0, 26, 64, 30);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })();
  const facM = new THREE.MeshStandardMaterial({color: '#ffffff', map: winTex, roughness: 0.55, metalness: 0.1, flatShading: true});
  const frontM = facM.clone(); frontM.transparent = true; frontM.depthWrite = true;
  const topFM = facM.clone(); topFM.transparent = true;
  const wall = (w, h, mat, x, y, z, ry, rep) => { const g = new THREE.PlaneGeometry(w, h); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 3, uv.getY(i) * h / 1); const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; tw.add(m); return m; };
  const HB = HT - HS - 6, YB = HS + HB / 2; // тело стен без верхнего яруса (он — отдельно, «xtop»)
  wall(12, HB, facM, 0, YB, -HW, Math.PI); wall(12, HB, facM, HW, YB, 0, Math.PI / 2); wall(12, HB, facM, -HW, YB, 0, -Math.PI / 2);
  const front = wall(12, HB, frontM, 0, YB, HW, 0); front.renderOrder = 4;
  wall(12, 6, facM, 0, HT - 3, -HW, Math.PI); wall(12, 6, facM, HW, HT - 3, 0, Math.PI / 2); wall(12, 6, facM, -HW, HT - 3, 0, -Math.PI / 2);
  const frontTop = wall(12, 6, topFM, 0, HT - 3, HW, 0); frontTop.renderOrder = 4;
  // задник «аквариума» за передним фасадом, перекрытия-рёбра, днище корпуса
  box(11.6, HT - 6 - HS, 0.2, 'backing', 0, (HT - 6 + HS) / 2, HW - 2.2, {parent: tw, r: 0.02, cast: false});
  for (let k = 0; k <= TIERS; k++) box(11.8, 0.35, 2.0, 'concreteC', 0, HS + 0.2 + k * TH, HW - 1.1, {parent: tw, r: 0.02, cast: false});
  box(11.6, 6, 0.2, 'backing', 0, HT - 3, -1.2, {parent: tw, r: 0.02, cast: false});
  box(12.2, 0.6, 12.2, 'concreteC', 0, HS + 0.3, 0, {parent: tw, r: 0.05});
  // скошенная крыша (скат к +x), белая
  { const s = new THREE.Shape(); s.moveTo(-HW, 0); s.lineTo(HW, 0); s.lineTo(HW, 0.6); s.lineTo(-HW, HR - HT); s.lineTo(-HW, 0);
    const g = new THREE.ExtrudeGeometry(s, {depth: 12, bevelEnabled: false}); g.translate(0, HT, -HW); add(g, 'alu', 0, 0, 0, {parent: tw}); }
  for (let i = 1; i < 6; i++) { const x = -HW + i * 2, y = HT + (HR - HT) * (HW - x) / 12 + 0.06; box(0.12, 0.12, 12.1, 'steel', x, y, 0, {parent: tw, r: 0.01, cast: false, rot: [0, 0, -Math.atan((HR - HT) / 12)]}); }
  // ноги: 4 посередине сторон + ядро в центре
  const stM = K.M('concreteC', {}).clone(), stBase = stM.color.clone();
  const stilts = [[0, SX], [0, -SX], [SX, 0], [-SX, 0]].map(([x, z]) => add(K.rbox(SW, HS, SW, 0.05), 'x', x, HS / 2, z, {parent: tw, material: stM}));
  box(3.6, HS, 3.6, 'concreteC', 0, HS / 2, 0, {parent: tw, r: 0.05});
  box(1.0, 2.2, 0.08, 'glassT', 0, 1.2, 1.84, {parent: tw, r: 0.01, cast: false, mat: {emissive: 1, win: 1, ei: 0.6}});

  // ── раскосы V на переднем фасаде: края, центральная стойка, диагонали угол → центр низа яруса
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const brM = K.M('brace', {}).clone(), brBase = brM.color.clone();
  const bar = (a, b, th) => { const m = new THREE.Mesh(unit, brM); const dx = b[0] - a[0], dy = b[1] - a[1]; m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, HW - 0.55); m.scale.set(Math.hypot(dx, dy), th, 0.45); m.rotation.z = Math.atan2(dy, dx); m.castShadow = true; tw.add(m); return m; };
  const J = [];
  for (let k = 0; k < TIERS; k++) {
    const y0 = HS + 0.4 + k * TH, y1 = y0 + TH;
    bar([-HW + 0.3, y0], [-HW + 0.3, y1], 0.45); bar([HW - 0.3, y0], [HW - 0.3, y1], 0.45); bar([0, y0], [0, y1], 0.5);
    bar([-HW + 0.3, y1], [0, y0], 0.4); bar([HW - 0.3, y1], [0, y0], 0.4); bar([-HW + 0.3, y1], [HW - 0.3, y1], 0.3);
    for (const [x, y] of [[0, y0], [-HW + 0.3, y1], [HW - 0.3, y1], [-HW / 2 + 0.15, (y0 + y1) / 2], [HW / 2 - 0.15, (y0 + y1) / 2]]) J.push([x, y]);
  }
  const jM = K.M('joint', {}).clone(), jBase = jM.color.clone();
  const joints = J.map(([x, y]) => add(K.rbox(0.75, 0.75, 0.2, 0.04), 'x', x, y, HW - 0.22, {parent: tw, material: jM, cast: false}));
  const plates = J.map(([x, y]) => add(K.rbox(1.15, 1.15, 0.12, 0.03), 'plate', x, y, HW - 0.1, {parent: tw, cast: false}));
  // порядок сварки: снизу вверх
  const order = J.map((p, i) => i).sort((a, b) => J[a][1] - J[b][1] || J[a][0] - J[b][0]); const rankOf = []; order.forEach((j, r) => { rankOf[j] = r; });
  // искры: маленькие яркие ромбы, по 6 на «текущий» стык
  const spM = new THREE.MeshBasicMaterial({color: '#ffc46a'}); const sparks = []; for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), spM); m.visible = false; tw.add(m); sparks.push(m); }

  // ── груз 400 т под крышей (верхний ярус): бетонный блок на опорах, пружины-поршни, лампа питания
  const tmd = new THREE.Group(); tmd.position.set(0, HT - 5.4, 2.2); tw.add(tmd);
  box(4.2, 1.8, 2.8, 'tmdC', 0, 0.9, 0, {parent: tmd, r: 0.06});
  for (const s of [-1, 1]) { cyl(0.22, 0.22, 1.6, 'spring', s * 2.9, 0.9, 0, {parent: tw ? tmd : tmd, rot: [0, 0, Math.PI / 2], seg: 8}); }
  box(11.6, 0.4, 7.0, 'concreteC', 0, HT - 5.8, 2.4, {parent: tw, r: 0.02});
  for (const s of [-1, 1]) box(0.5, 1.6, 2.6, 'steel', s * 4.9, HT - 4.6, 2.2, {parent: tw, r: 0.03});
  const lampM = new THREE.MeshStandardMaterial({color: '#2b3a2f', emissive: new THREE.Color('#5cff86'), emissiveIntensity: 1.2, flatShading: true});
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.15), lampM); lamp.position.set(-4.9, HT - 3.5, 3.55); tw.add(lamp);

  // ── город: кварталы Манхэттена с окнами, баки на крышах, Крайслер и Эмпайр вдали
  const cTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#bdb6aa'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#4c6680';
    for (let x = 3; x < 64; x += 16) g.fillRect(x, 6, 12, 44); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })();
  const bmats = ['#c9a487', '#a9aab4', '#d8cdbb', '#8f7f78', '#b9b1a4'].map((col) => new THREE.MeshStandardMaterial({color: col, map: cTex, roughness: 1, flatShading: true, emissive: new THREE.Color('#000000')}));
  const bld = (x, z, w, d, h, k) => { const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const f = Math.floor(i / 4); const sx = f < 2 ? d : w; uv.setXY(i, uv.getX(i) * sx / 2.5, uv.getY(i) * h / 1.5); } g.translate(x, h / 2, z);
    const m = new THREE.Mesh(g, bmats[((k % 5) + 5) % 5]); m.receiveShadow = true; m.castShadow = true; scene.add(m); box(w + 0.3, 0.3, d + 0.3, 'roofT', x, h + 0.15, z, {r: 0.02, cast: false}); return m; };
  const r1 = rnd(7);
  for (let bx = -8; bx <= 7; bx++) for (let bz = -9; bz <= 4; bz++) {
    const cx = bx * 30 + 28, cz = bz * 30 + 28; // центр квартала (улицы на x = k·30 ± 13)
    for (const [ox, oz] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) {
      const x = cx + ox, z = cz + oz; if (Math.abs(x) < 20 && Math.abs(z) < 20) continue; if (z > 40 && Math.abs(x) < 70) continue;
      const far = Math.hypot(x, z); const w = 8 + r1() * 3, d = 8 + r1() * 3; const front = z > -24 && far < 170;
      if (front && far < 62) continue;
      const h = front ? 3 + r1() * 6 : 6 + r1() * 14 + (far > 60 ? r1() * 22 : 0) + (r1() < 0.12 ? 20 : 0);
      bld(x, z, w, d, h, bx * 7 + bz * 3 + (ox > 0 ? 1 : 0) + 20);
      if (h < 14 && r1() < 0.5) { cyl(0.7, 0.7, 1.3, 'wood', x + 1.5, h + 1.0, z, {seg: 8, cast: false}); add(new THREE.ConeGeometry(0.8, 0.6, 8), 'woodDark', x + 1.5, h + 1.95, z, {cast: false}); }
    }
  }
  // низкие дома через улицу спереди (не закрывают башню)
  for (let i = 0; i < 8; i++) { const x = -60 + i * 16 + r1() * 3; bld(x, 46 + r1() * 4, 11, 8, 3 + r1() * 3, i); }
  // Крайслер (ступени + шпиль) и Эмпайр-стейт вдали
  const tall = (x, z, steps, col) => { steps.forEach(([w, h0, h1]) => box(w, h1 - h0, w, col, x, (h0 + h1) / 2, z, {r: 0.05})); };
  tall(16, -120, [[8, 0, 48], [6, 48, 56], [4.6, 56, 60], [3.4, 60, 63]], 'chrys');
  for (let i = 0; i < 4; i++) add(new THREE.CylinderGeometry(0.4, 1.8 - i * 0.35, 1.4, 4, 1, false), 'chrys', 16, 63.7 + i * 1.3, -120, {rot: [0, Math.PI / 4, 0], cast: false});
  add(new THREE.ConeGeometry(0.35, 6, 6), 'steel', 16, 71.5, -120, {cast: false});
  tall(-50, -230, [[16, 0, 22], [11, 22, 76], [8, 76, 86], [5, 86, 92], [3, 92, 96]], 'bldB');
  add(new THREE.CylinderGeometry(0.4, 1.1, 8, 8), 'steel', -50, 100, -230, {cast: false});
  hills(K, 'hillFar', -330, -400, (x, z) => 6 + 18 * (0.5 + 0.5 * Math.sin(x * 0.01 + 0.4)) + 6 * vnoise(x * 0.015, 5, z * 0.02), 10);
  // такси на авеню
  const cars = []; for (let i = 0; i < 8; i++) { const c = new THREE.Group(); scene.add(c); box(0.95, 0.42, 0.45, i % 3 === 1 ? 'carBody' : 'taxi', 0, 0.32, 0, {parent: c, r: 0.06}); box(0.5, 0.28, 0.4, 'glassDark', -0.05, 0.6, 0, {parent: c, r: 0.05}); c.rotation.y = Math.PI / 2; cars.push(c); }
  const clouds = [cloud(sky, -80, 120, -240, 10, 51), cloud(sky, 40, 130, -260, 12, 52), cloud(sky, 120, 110, -220, 9, 53), cloud(sky, -160, 125, -270, 11, 54)];
  // ураган: тёмная гряда туч у горизонта, подходит и уходит вправо (в океан)
  const stormM = K.M('storm', {}); const storm = new THREE.Group(); scene.add(storm);
  for (let i = 0; i < 7; i++) { const g = cloud(storm, -110 + i * 36, 62 + (i % 2) * 12, -240 + (i % 3) * 15, 18 + (i % 3) * 4, 300 + i); g.traverse((o) => { if (o.isMesh) o.material = stormM; }); }

  // ── ветер: светлые штрихи; держим позади переднего фасада (z ≤ HW + 1), далеко от камер
  const r2 = rnd(77); const streaks = []; for (let i = 0; i < 30; i++) { const m = box(1, 0.3, 0.3, 'white', 0, 0, 0, {r: 0.05, cast: false}); streaks.push({m, L: 3 + r2() * 5, u0: r2() * 90, y: lerp(14, 66, r2()), s: lerp(-26, 26, r2()), v: 22 + r2() * 12}); }

  const Yc = new THREE.Color('#f2c230'), Rc = new THREE.Color('#d8432f'), V = new THREE.Vector3();
  const animate = (q) => {
    const t = q.t ?? 0, amp = q.amp ?? 0, wind = q.wind ?? 0, wd = sm(q.wdir ?? 0), xr = sm(q.xray ?? 0), xt = sm(q.xtop ?? 0);
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.5 + 0.2 * i) * (1 + 2 * wind); });
    const s = Math.sin((2 * Math.PI * t) / TP);
    tw.rotation.z = -amp * 0.012 * s * (1 - 0.3 * wd); tw.rotation.x = amp * 0.012 * s * 0.7 * wd;
    frontM.opacity = 1 - 0.82 * xr; front.visible = frontM.opacity > 0.03; topFM.opacity = 1 - 0.85 * xt;
    stM.color.copy(stBase).lerp(Yc, sm(q.hlS ?? 0));
    brM.color.copy(brBase).lerp(Yc, sm(q.hlB ?? 0) * 0.8);
    jM.color.copy(jBase).lerp(Yc, sm(q.hlJ ?? 0)).lerp(Rc, sm(q.red ?? 0));
    chM.color.copy(chBase).lerp(Yc, 0.5 * sm(q.hlC ?? 0));
    const nW = (q.weld ?? 0) * J.length, cur = Math.min(J.length - 1, Math.floor(nW));
    plates.forEach((m, i) => { const k = rankOf[i]; const a = Math.max(0, Math.min(1, nW - k)); m.visible = a > 0.02; m.scale.set(Math.max(0.05, a), Math.max(0.05, a), 1); });
    const sp = q.spark ?? 0; const jc = J[order[cur]];
    sparks.forEach((m, i) => { const u = ((t * 2.3 + i * 0.37) % 1 + 1) % 1; m.visible = sp > 0.05 && u < 0.85 && (q.weld ?? 0) < 0.999;
      if (m.visible) { const a = i * 2.4; m.position.set(jc[0] + Math.cos(a) * u * 1.4, jc[1] + Math.sin(a) * u * 0.9 - u * u * 1.6, HW + 0.15 + u * 0.4); m.scale.setScalar((1 - u) * 1.3); } });
    const off = sm(q.off ?? 0); tmd.position.x = (q.tmd ?? 0) * (1 - off) * 1.1 * Math.sin((2 * Math.PI * t) / TP + Math.PI);
    lampM.emissive.set(off > 0.5 ? '#ff3b2a' : '#5cff86'); lampM.emissiveIntensity = off > 0.5 ? 0.9 : 1.2;
    const st = q.storm ?? 0; storm.visible = st > 0.02; storm.position.set(st > 1 ? (st - 1) * 260 : 0, 0, st <= 1 ? (1 - st) * -120 : 0);
    // ветер: направление в лоб (−x → +x) или наискосок из угла (−x,+z → +x,−z)
    const dx = Math.cos(-wd * Math.PI / 4), dz = Math.sin(-wd * Math.PI / 4), px = -dz, pz = dx;
    streaks.forEach((k) => { const u = ((k.u0 + t * k.v) % 90) - 45; let x = dx * u + px * k.s, z = dz * u + pz * k.s; if (z > HW + 1) z = HW + 1 - (z - HW - 1) * 0.2;
      const inside = Math.abs(x) < HW + 1 && Math.abs(z) < HW + 1; k.m.visible = wind > 0.05 && !inside && Math.hypot(x, z) < 44;
      k.m.position.set(x, k.y, z); k.m.rotation.y = wd * Math.PI / 4; k.m.scale.set(k.L * Math.max(0.01, wind), 1, 1); });
    cars.forEach((c, i) => { const u = (((i * 47 + t * (6 + i % 3)) % 300) + 300) % 300 - 220; c.position.set(i % 2 ? 12.2 : 13.8, 0.12, i % 2 ? -u : u); c.rotation.y = i % 2 ? Math.PI / 2 : -Math.PI / 2; });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
