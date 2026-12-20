// @ts-nocheck
// Мир «Пизанская башня — спасли подкопом» (20.12, «Энциклопедия!»), 1 ед. = 1 м. Площадь Чудес: газон, собор, баптистерий,
// городская стена, черепичные крыши, тосканские холмы. Срез земли по z = 0; под башней «окно-аквариум» |x| < 26 (q.xr —
// передняя грань окна прозрачнеет), за ним стенки ямы со слоями: супесь A (0…−10), мягкая глина B (−10…−29), песок C.
// Башня клонится к +x (юг), север = −x: свинец, буры. Каркас — kuron/ondol (срез + свой мир).
// q: t, xr (окно 0..1), fl (этажи 0..8), tilt (наклон, °), cons (глина окрепла 0..1), wd (вода уходит 0..1), plumb (отвес 0..1),
//    closed (ограда 0..1), lead (свинец 0..1), drill (буры 0..1), ext (вынимают землю 0..1), sink (стрелка юг 0..1), nsink (стрелка север 0..1)
import * as THREE from 'three';
import {makeKit, ground, hills, house, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 1;
const TX = 0, TZ = -14, WX = 26, PZ = -30, BOT = -34, PIV = -1.5;
const HS = [11, 5.6, 5.6, 5.6, 5.6, 5.6, 5.6, 8.4];
const COMP = [0, 0, 0, 0, 0.5, 0.5, 0.5, 0.6].map((d) => (d * Math.PI) / 180); // верх достраивали «бананом»
export function S(x, z) {
  const far = sm((-z - 92) / 70);
  return far * (5 + 9 * vnoise(x * 0.02, 1, z * 0.02)) + sm((Math.abs(x) - 150) / 60) * 6;
}
const bA = (x) => -10 + 0.7 * Math.sin(x * 0.09 + 0.5) - 1.6 * Math.exp(-(((x - 2) / 13) ** 2));
const bB = (x) => -29 + 0.9 * Math.sin(x * 0.05 + 1.3);
const COL = {grass: '#86b85a', marble: '#f1eadc', marbleD: '#e2d8c6', soilTop: '#6f5240', layA: '#dcc394', clayB: '#8a9bb0', sandC: '#dcc690',
  wallT: '#d2b48a', roofT: '#c8603f', lead: '#7a808a', rig: '#e2a53a', heap: '#9a7a58', pathM: '#e6dfd0', bronze: '#a17a45', wallB: '#efd2a8', wallC: '#e8c49a', cypress: '#3d6b4a', pine: '#5c8a50',
  hillMid: '#a8b98e', hillFar: '#b7c3cf', fence: '#d8483a', arrow: '#e46a3a', arrowN: '#3f86d8', plumbC: '#c8323a', ruler: '#f2c23a'};

export const ORBITS = {
  hook: {c: [TX, 34, TZ], r: [128, 112], h: [-12, -6], a: [-62, 38], fov: 42},
  mid: {c: [TX, 30, TZ], r: [104, 96], h: [-6, -10], a: [55, -25], fov: 42},
  fin: {c: [TX, 34, TZ], r: [112, 128], h: [-6, -12], a: [38, -62], fov: 42},
};
const oAt = (o, k) => { const a = o.a[k] * Math.PI / 180; return {pos: [o.c[0] + o.r[k] * Math.sin(a), o.c[1] + o.h[k], o.c[2] + o.r[k] * Math.cos(a)], look: [...o.c], fov: o.fov}; };
export const CAMS = {
  hookStart: oAt(ORBITS.hook, 0), hookEnd: oAt(ORBITS.hook, 1), midStart: oAt(ORBITS.mid, 0), midEnd: oAt(ORBITS.mid, 1), finEnd: oAt(ORBITS.fin, 1),
  front: {pos: [34, 16, 92], look: [0, 25, -14], fov: 42},
  front2: {pos: [18, 10, 78], look: [0, 20, -14], fov: 42},
  xr: {pos: [5, 3, 66], look: [0, -9, -14], fov: 44},
  xrT: {pos: [8, 6, 104], look: [0, 10, -14], fov: 44},
  xrT2: {pos: [-6, 6, 100], look: [0, 11, -14], fov: 44},
  clay: {pos: [3, -13, 34], look: [0, -16, -14], fov: 44},
  clay2: {pos: [-4, -9, 40], look: [0, -13, -14], fov: 44},
  base: {pos: [20, 7, 52], look: [2, 6, -14], fov: 42},
  lead: {pos: [-34, 9, 28], look: [-10, 2, -14], fov: 42},
  lead2: {pos: [-26, 6, 34], look: [-10, 0, -14], fov: 42},
  drill: {pos: [-8, 2.5, 52], look: [-10, -3, -14], fov: 44},
  ext: {pos: [-14, -2, 24], look: [-11, -3.5, -14], fov: 44},
  plumb: {pos: [42, 22, 70], look: [3, 22, -14], fov: 42},
  wide: {pos: [70, 38, 150], look: [-25, 18, -40], fov: 42},
  hero: {pos: [22, 4, 70], look: [1, 27, -14], fov: 44},
  cover: {pos: [30, 10, 92], look: [0, 22, -14], fov: 42},
};
export const T = {tower: [TX, 40, TZ], clay: [-14, -18, -1], layA: [16, -6, -1], found: [-6, -2.2, -14], lead: [-11, 1.4, -15], drill: [-13, -2.5, -14],
  tip: [-8, -4.6, -14], heap: [-30, 1.2, -12], top: [4, 52, TZ], foot: [4.5, 0.3, TZ], duomo: [-60, 30, -34], water: [0, -18, -6], fence: [12, 1.2, -2]};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 170; scene.fog.far = 560; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -110; c.right = 110; c.top = 110; c.bottom = -110; c.far = 400; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, COL);
  const {add, box, cyl, blob, cloud, M} = K;

  // ── текстуры (крупные, низкий контраст — без муара)
  const canvasTex = (w, h, draw, rx = 1) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(rx, 1); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const arch = (g, x0, x1, y0, y1) => { const r = (x1 - x0) / 2; g.beginPath(); g.moveTo(x0, y1); g.lineTo(x0, y0 + r); g.arc(x0 + r, y0 + r, r, Math.PI, 0); g.lineTo(x1, y1); g.closePath(); };
  const coreTex = canvasTex(128, 128, (g) => { g.fillStyle = '#f1eadc'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#e6ddcb'; for (const y of [20, 62, 104]) g.fillRect(0, y, 128, 10); g.fillStyle = '#4c423a'; arch(g, 46, 82, 34, 128); g.fill(); }, 12);
  const baseTex = canvasTex(128, 256, (g) => { g.fillStyle = '#f1eadc'; g.fillRect(0, 0, 128, 256); g.fillStyle = '#e4dac8'; arch(g, 16, 112, 30, 256); g.fill(); g.strokeStyle = '#cdbfa8'; g.lineWidth = 6; arch(g, 16, 112, 30, 256); g.stroke(); g.fillStyle = '#e9e0cf'; g.fillRect(0, 0, 9, 256); g.fillRect(119, 0, 9, 256); g.fillStyle = '#5a4d42'; for (const x of [54]) { arch(g, x, x + 20, 120, 160); g.fill(); } }, 15);
  const belTex = canvasTex(128, 128, (g) => { g.fillStyle = '#f1eadc'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#3f3630'; arch(g, 30, 98, 14, 128); g.fill(); }, 6);
  const duoTex = canvasTex(128, 128, (g) => { g.fillStyle = '#f0e8d8'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#ddd2bf'; for (let y = 0; y < 128; y += 32) g.fillRect(0, y, 128, 9); g.fillStyle = '#b9ab95'; arch(g, 20, 54, 70, 118); g.fill(); arch(g, 74, 108, 70, 118); g.fill(); });
  const mm = (map, o = {}) => new THREE.MeshStandardMaterial({map, color: '#ffffff', roughness: 0.9, flatShading: false, side: o.side ?? THREE.FrontSide});
  const speck = (() => { const t = canvasTex(256, 256, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256); const r = rnd(5); for (let k = 0; k < 90; k++) { const x = r() * 256, y = r() * 256, R = 8 + r() * 30, gr = g.createRadialGradient(x, y, 0, x, y, R), c = r() < 0.5 ? '0,0,0' : '255,255,255'; gr.addColorStop(0, `rgba(${c},0.10)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R); } }); t.wrapT = THREE.RepeatWrapping; return t; })();

  // ── земля, газон, дорожки
  ground(K, S, 'grass', -270, 190, -175, 2.5);
  hills(K, 'hillMid', -170, -290, (x, z) => 10 + 22 * sm((-z - 170) / 70) * (0.55 + 0.45 * Math.sin(x * 0.03 + 0.6)) + 6 * vnoise(x * 0.04, 0, z * 0.04), 4);
  hills(K, 'hillFar', -280, -420, (x, z) => 30 + 55 * sm((-z - 280) / 90) * (0.5 + 0.5 * Math.sin(x * 0.02 + 2.2)) + 8 * vnoise(x * 0.03, 3, z * 0.03), 8);
  for (const [x0, x1, z] of [[-140, 60, -3.5], [-35, 30, -46]]) box(x1 - x0, 0.12, 3, 'pathM', (x0 + x1) / 2, 0.16, z, {r: 0.03, cast: false});
  box(3, 0.12, 40, 'pathM', 22, 0.16, -26, {r: 0.03, cast: false});

  // ── срез: слои. Передняя грань (вне окна) непрозрачная, в окне — прозрачнеет; стенки ямы за окном
  const LAY = [['soilTop', (x) => S(x, 0), (x) => -0.6], ['layA', (x) => -0.6, bA], ['clayB', bA, bB], ['sandC', bB, () => BOT]];
  const matL = {}; for (const [r] of LAY) { const m = new THREE.MeshStandardMaterial({color: COL[r], map: speck, roughness: 1}); matL[r] = m; }
  for (const r in matL) matL[r].side = THREE.DoubleSide;
  const winM = {}; for (const [r] of LAY) { const m = matL[r].clone(); m.transparent = true; m.depthWrite = false; winM[r] = m; }
  // плоскость: (u, y) → точка; uv по мировым метрам
  const face = (u0, u1, du, map3, mats, ro) => {
    for (const [r, top, bot] of LAY) {
      const P = [], U = [];
      for (let u = u0; u < u1 - 1e-6; u += du) {
        const ub = Math.min(u1, u + du), q = [[u, top(u)], [ub, top(ub)], [ub, bot(ub)], [u, bot(u)]];
        for (const i of [0, 3, 1, 1, 3, 2]) { const p = map3(q[i][0], q[i][1]); P.push(...p); U.push(q[i][0] / 14, q[i][1] / 14); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, mats[r]); m.receiveShadow = true; if (ro) m.renderOrder = ro; scene.add(m);
    }
  };
  face(-270, -WX, 1, (u, y) => [u, y, 0], matL); face(WX, 190, 1, (u, y) => [u, y, 0], matL);
  face(-WX, WX, 1, (u, y) => [u, y, 0], winM, 20);
  face(-WX, WX, 1, (u, y) => [u, y, PZ], matL);                              // задняя стенка
  face(PZ, 0, 1, (u, y) => [-WX, y, u], matL); face(PZ, 0, 1, (u, y) => [WX, y, -u + PZ], matL); // боковые (нормали внутрь)
  { const g = new THREE.PlaneGeometry(2 * WX, -PZ).rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, matL.sandC); m.position.set(0, BOT, PZ / 2); scene.add(m); }
  // камешки в срезе вне окна
  { const r = rnd(12); for (let k = 0; k < 70; k++) { const x = (r() < 0.5 ? -1 : 1) * lerp(WX + 2, 150, r()), y = lerp(-1, BOT + 1, r()); if (y < bA(x) && y > bB(x)) continue; add(blob(0.35 + r() * 0.5, 400 + k, 0.3, 1.5, 1.3, 0.8, 0.6), y > bA(x) ? 'stone' : 'pebble', x, y, 0.05, {cast: false}); } }

  // ── башня: поворот вокруг основы фундамента; этажи вложены (изгиб верха)
  const TG = new THREE.Group(); TG.position.set(TX, PIV, TZ); scene.add(TG);
  const TL = new THREE.Group(); TL.position.y = -PIV; TG.add(TL);
  const marble = mm(null); marble.color.set(COL.marble);
  const marbleDS = marble.clone(); marbleDS.side = THREE.DoubleSide;
  { // фундамент-кольцо (r 2.3…9.8, глубина 3 м)
    const pr = [[2.3, -3], [9.8, -3], [9.8, 0.25], [8.2, 0.25], [8.2, 0.45], [2.3, 0.45]].map(([a, b]) => new THREE.Vector2(a, b));
    add(new THREE.LatheGeometry(pr, 40), 'stone', 0, 0, 0, {parent: TL, mat: {}});
  }
  const G = [], B = [], colGeo = new THREE.CylinderGeometry(0.27, 0.3, 1, 7);
  let par = TL;
  for (let i = 0; i < 8; i++) {
    const g = new THREE.Group(); g.position.y = i === 0 ? 0.45 : HS[i - 1]; g.rotation.z = COMP[i]; par.add(g);
    const b = new THREE.Group(); g.add(b); G.push(g); B.push(b); par = g;
    const H = HS[i];
    if (i === 0) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(7.74, 7.8, H, 48, 1, true), mm(baseTex)); c.position.y = H / 2; c.castShadow = c.receiveShadow = true; b.add(c);
      box(2.2, 4.2, 0.5, 'door', 0, 2.1, 7.62, {parent: b, r: 0.05});
    } else if (i < 7) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(7.98, 7.98, 0.5, 48), marble); s.position.y = 0.25; s.castShadow = s.receiveShadow = true; b.add(s);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(6.05, 6.05, H - 0.5, 40, 1, true), mm(coreTex)); c.position.y = 0.5 + (H - 0.5) / 2; c.receiveShadow = true; b.add(c);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(7.62, 7.62, 1.25, 48, 1, true), marbleDS); band.position.y = H - 0.75; band.castShadow = band.receiveShadow = true; b.add(band);
      const n = 30, im = new THREE.InstancedMesh(colGeo, marble, n), m4 = new THREE.Matrix4(), hC = H - 0.5 - 1.38;
      for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; m4.compose(new THREE.Vector3(7.45 * Math.cos(a), 0.5 + hC / 2, 7.45 * Math.sin(a)), new THREE.Quaternion(), new THREE.Vector3(1, hC, 1)); im.setMatrixAt(k, m4); }
      im.castShadow = true; im.receiveShadow = true; b.add(im);
    } else {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(7.98, 7.98, 0.5, 48), marble); s.position.y = 0.25; b.add(s);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(4.95, 4.95, H - 1.4, 36, 1, true), mm(belTex)); c.position.y = 0.5 + (H - 1.4) / 2; c.castShadow = c.receiveShadow = true; b.add(c);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(5.45, 5.45, 1.0, 40, 1, true), marbleDS); band.position.y = H - 1.4; b.add(band);
      const n = 18, im = new THREE.InstancedMesh(colGeo, marble, n), m4 = new THREE.Matrix4(), hC = H - 2.4;
      for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; m4.compose(new THREE.Vector3(5.3 * Math.cos(a), 0.5 + hC / 2, 5.3 * Math.sin(a)), new THREE.Quaternion(), new THREE.Vector3(0.9, hC, 0.9)); im.setMatrixAt(k, m4); }
      im.castShadow = true; b.add(im);
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(5.7, 5.7, 0.45, 40), marble); roof.position.y = H - 0.65; roof.castShadow = true; b.add(roof);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.0, 0.9, 32), M('marbleD')); cap.position.y = H; b.add(cap);
      // колокола в проёмах
      for (let k = 0; k < 3; k++) { const a = -0.6 + k * 0.9; const pr = [[0.001, -0.9], [0.62, -0.9], [0.52, -0.6], [0.36, 0], [0.3, 0.3], [0.001, 0.36]].map(([p, q]) => new THREE.Vector2(p, q)); add(new THREE.LatheGeometry(pr, 10), 'bronze', 4.1 * Math.cos(a), 4.6, 4.1 * Math.sin(a), {parent: b, mat: {}}); }
    }
  }
  const topMark = new THREE.Object3D(); topMark.position.y = HS[7]; G[7].add(topMark);

  // ── свинцовый противовес: бетонный пояс с севера + слитки
  const LEAD = [];
  {
    const sh = new THREE.Shape(); sh.absarc(0, 0, 12.6, Math.PI * 0.68, Math.PI * 1.32, false); sh.absarc(0, 0, 10.2, Math.PI * 1.32, Math.PI * 0.68, true);
    const g = new THREE.ExtrudeGeometry(sh, {depth: 0.7, bevelEnabled: false}); g.rotateX(-Math.PI / 2);
    const collar = add(g, 'concrete', TX, 0.05, TZ, {}); LEAD.push({m: collar, ord: -1});
    let k = 0;
    for (let lay = 0; lay < 4; lay++) for (let j = 0; j < 12; j++) {
      const a = Math.PI * (0.72 + 0.56 * (j + 0.5) / 12), rr = 11.4, m = box(1.15, 0.36, 1.35, 'lead', TX + rr * Math.cos(a), 0.95 + lay * 0.4, TZ + rr * Math.sin(a), {r: 0.04});
      m.rotation.y = -a; LEAD.push({m, ord: k / 48, y0: m.position.y}); k++;
    }
  }
  // ── буры: 9 видимых из 41, станки на газоне с севера, трубы наклонно под северный край
  const DR = [], NDR = 9, crumbs = [];
  {
    const r = rnd(31);
    for (let i = 0; i < NDR; i++) {
      const z = TZ - 7.5 + (15 * i) / (NDR - 1), a = new THREE.Vector3(-21.5, 0.4, z), b = new THREE.Vector3(-8.6 + 0.6 * Math.cos(i), -4.4 - 0.4 * r(), z + (r() - 0.5));
      const L = a.distanceTo(b), dir = b.clone().sub(a).normalize();
      const tg = new THREE.Group(); tg.position.copy(a); tg.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir); scene.add(tg);
      const tube = add(new THREE.CylinderGeometry(0.22, 0.22, 1, 8).translate(0, -0.5, 0), 'metal', 0, 0, 0, {parent: tg, mat: {metal: 0.3, rough: 0.5}});
      const rig = new THREE.Group(); rig.position.set(a.x - 1.2, 0, z); scene.add(rig);
      box(2.2, 1.1, 1.2, 'rig', 0, 0.6, 0, {parent: rig, r: 0.06}); box(0.25, 3.2, 0.25, 'rig', 0.6, 2.2, 0, {parent: rig, r: 0.04}); box(1.4, 0.2, 0.3, 'dark', 0.3, 3.7, 0, {parent: rig, r: 0.03});
      const cav = add(blob(0.55, 90 + i, 0.25, 1.4), 'dark', b.x, b.y, b.z, {cast: false});
      DR.push({tg, tube, rig, L, a, b, cav, ord: i / NDR});
      for (let k = 0; k < 5; k++) crumbs.push({i, k, m: add(blob(0.3, 200 + i * 7 + k, 0.3, 1.6), 'rig', 0, 0, 0, {cast: false})});
    }
  }
  const heap = add(blob(1, 777, 0.3, 1.4, 3.0, 1.3, 2.4), 'heap', -30, 0, -12, {});
  const bucket = cyl(0.45, 0.35, 0.8, 'bucket', -27, 0.45, -16.5, {seg: 10});
  // ── вода уходит из глины (капли вверх)
  const NWD = 70, wdM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 8, 6), new THREE.MeshStandardMaterial({color: '#9be0ff', emissive: '#4fb0f0', emissiveIntensity: 0.8, roughness: 0.3}), NWD);
  scene.add(wdM); const WD = []; { const r = rnd(8); for (let k = 0; k < NWD; k++) WD.push([lerp(-13, 13, r()), lerp(-26, -3, r()), r()]); }
  // ── стрелки «давит/оседает»
  const arrow = (role, x, y, z, len) => { const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g); add(new THREE.CylinderGeometry(0.45, 0.45, len, 10).translate(0, len / 2 + 1.3, 0), role, 0, 0, 0, {parent: g, cast: false}); add(new THREE.ConeGeometry(1.1, 1.6, 12).rotateX(Math.PI).translate(0, 0.8, 0), role, 0, 0, 0, {parent: g, cast: false}); return g; };
  const arS = arrow('arrow', 7.5, -9, TZ + 8, 4.5), arN = arrow('arrowN', -7.8, -9, TZ + 8, 4.5);
  // ── отвес и линейка
  const plumbL = add(new THREE.CylinderGeometry(0.12, 0.12, 1, 6).translate(0, -0.5, 0), 'plumbC', 0, 0, 0, {cast: false});
  const plumbB = add(new THREE.ConeGeometry(0.7, 1.4, 10).rotateX(Math.PI), 'plumbC', 0, 0, 0, {cast: false});
  const ruler = add(new THREE.BoxGeometry(1, 0.2, 1.0).translate(0.5, 0, 0), 'ruler', 0, 0.42, TZ + 9.6, {cast: false});
  // ── ограда 1990
  const FEN = new THREE.Group(); FEN.position.set(TX, 0, TZ); scene.add(FEN);
  { for (let k = 0; k < 36; k++) { const a = (k / 36) * Math.PI * 2; cyl(0.1, 0.1, 1.3, 'metal', 15.5 * Math.cos(a), 0.65, 15.5 * Math.sin(a), {parent: FEN, seg: 5}); }
    for (const y of [0.7, 1.15]) add(new THREE.TorusGeometry(15.5, 0.09, 5, 90).rotateX(Math.PI / 2), 'fence', 0, y, 0, {parent: FEN, cast: false}); }

  // ── собор, баптистерий, Кампосанто
  const dm = mm(duoTex); duoTex.repeat.set(6, 2); duoTex.wrapT = THREE.RepeatWrapping;
  const gable = (w, h, d, x, y, z, ry = 0) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2 - 0.4, 0); sh.lineTo(w / 2 + 0.4, 0); sh.lineTo(0, h); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, {depth: d, bevelEnabled: false}); g.translate(0, 0, -d / 2); const m = add(g, 'roofT', x, y, z, {rot: [0, ry, 0]}); return m; };
  const mbox = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), dm); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  { const DX = -78, DZ = -40;
    mbox(74, 26, 13, DX, 13, DZ); gable(13, 4, 74.6, DX, 26, DZ, Math.PI / 2);
    for (const s of [-1, 1]) { mbox(74, 15, 9, DX, 7.5, DZ + s * 11); gable(9, 2.4, 74.6, DX, 15, DZ + s * 11, Math.PI / 2); }
    mbox(12, 24, 46, DX + 22, 12, DZ); gable(12, 3.6, 46.6, DX + 22, 24, DZ, 0);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 7.5, 6, 24), dm); drum.position.set(DX + 22, 30, DZ); drum.castShadow = true; scene.add(drum);
    add(new THREE.SphereGeometry(7.6, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.25, 1), 'roofT', DX + 22, 33, DZ, {});
    const apse = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 22, 20, 1, false, 0, Math.PI), dm); apse.position.set(DX + 37, 11, DZ); apse.castShadow = true; scene.add(apse);
    add(new THREE.SphereGeometry(6.6, 16, 8, 0, Math.PI, 0, Math.PI / 2), 'roofT', DX + 37, 22, DZ, {});
    // баптистерий
    const BX = -175, BZ = -38; const pr = [[0.001, 0], [18, 0], [18, 17], [16.5, 17.5], [15, 26], [9, 34], [3, 38], [0.001, 39]].map(([a, b]) => new THREE.Vector2(a, b));
    const bp = new THREE.Mesh(new THREE.LatheGeometry(pr, 32), dm); bp.position.set(BX, 0, BZ); bp.castShadow = true; scene.add(bp);
    add(new THREE.CylinderGeometry(15.2, 15.2, 0.6, 32), 'roofT', BX, 26.2, BZ, {});
    // Кампосанто — длинная низкая галерея вдоль задней стены
    mbox(120, 11, 12, -95, 5.5, -66); gable(12, 2.2, 120.6, -95, 11, -66, Math.PI / 2);
  }
  // ── городская стена с зубцами и черепичный город за ней
  { const WZ = -82; box(380, 11, 2.6, 'wallT', -70, 5.5, WZ, {r: 0.1});
    const mg = new THREE.BoxGeometry(1.5, 1.4, 2.6), im = new THREE.InstancedMesh(mg, M('wallT'), 120), m4 = new THREE.Matrix4();
    for (let k = 0; k < 120; k++) { m4.makeTranslation(-258 + k * 3.15, 11.7, WZ); im.setMatrixAt(k, m4); } im.castShadow = true; scene.add(im);
    for (const x of [-210, -120, -10, 80]) { box(7, 16, 7, 'wallT', x, 8, WZ, {r: 0.1}); }
    const r = rnd(64), walls = ['wall', 'wallB', 'wallC'];
    for (let k = 0; k < 70; k++) { const x = lerp(-240, 160, r()), z = lerp(-92, -160, r()), y = S(x, z); const g = new THREE.Group(); g.position.set(x, y - 0.3, z); g.rotation.y = (r() < 0.5 ? 0 : Math.PI / 2) + (r() - 0.5) * 0.2; g.scale.set(1.9, 1.9 + r() * 1.4, 1.9); scene.add(g); house(K, 0, -2, 2, {parent: g, w: 5.2, wall: walls[k % 3]}); }
  }
  // ── кипарисы и пинии
  { const cg = new THREE.ConeGeometry(1.3, 11, 7).translate(0, 5.5, 0), r = rnd(21), mats = [];
    for (let k = 0; k < 200; k++) { const x = lerp(-260, 180, r()), z = lerp(-95, -260, r()); const s = 0.8 + r() * 0.6; mats.push(new THREE.Matrix4().compose(new THREE.Vector3(x, (z < -170 ? 10 + 22 * sm((-z - 170) / 70) * (0.55 + 0.45 * Math.sin(x * 0.03 + 0.6)) : S(x, z)) - 0.3, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s))); }
    for (const [x, z] of [[40, -20], [46, -32], [52, -12], [44, -48], [60, -30], [-150, -12], [-160, -60]]) mats.push(new THREE.Matrix4().makeTranslation(x, 0, z));
    const im = new THREE.InstancedMesh(cg, M('cypress'), mats.length); mats.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = true; scene.add(im);
    for (const [x, z, s] of [[62, -50, 1.2], [75, -20, 1], [-130, -10, 1.1], [90, -60, 1.3]]) { cyl(0.35 * s, 0.5 * s, 9 * s, 'trunk', x, 4.5 * s, z, {seg: 6}); add(blob(5 * s, 500 + x, 0.2, 1.3, 1.3, 0.38, 1.3), 'pine', x, 9.5 * s, z, {}); }
  }
  const clouds = [cloud(sky, -120, 110, -300, 9, 61), cloud(sky, 10, 125, -330, 10, 62), cloud(sky, 130, 105, -290, 8, 63), cloud(sky, -40, 140, -360, 11, 64)];

  // точки подписей при наклоне 5,5°
  const setTower = (tilt, fl) => {
    TG.rotation.z = -(tilt * Math.PI) / 180;
    for (let i = 0; i < 8; i++) { const s = Math.min(1, Math.max(0, fl - i)); B[i].scale.y = Math.max(1e-3, s); B[i].visible = s > 0.01; if (i > 0) G[i].position.y = HS[i - 1] * Math.min(1, Math.max(0, fl - (i - 1))); G[i].visible = s > 0.01; }
  };
  setTower(5.5, 8); scene.updateMatrixWorld(true);
  { const v = new THREE.Vector3(); topMark.getWorldPosition(v); T.top = [v.x - 3, v.y - 1, v.z]; T.foot = [v.x, 0.4, TZ + 9.6]; }

  const tv = new THREE.Vector3();
  const animate = (q) => {
    const t = q.t ?? 0;
    if (scene.fog) { scene.fog.near = 170; scene.fog.far = 560; }
    clouds.forEach((g, k) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.5 + 0.1 * k); });
    const xr = sm(q.xr ?? 0); for (const r in winM) { winM[r].opacity = 1 - 0.88 * xr; winM[r].depthWrite = xr < 0.02; }
    setTower(q.tilt ?? 5.0, q.fl ?? 8);
    // глина: мокрая синевато-серая → плотная (теплее и светлее)
    { const c = sm(q.cons ?? 0); matL.clayB.color.set(COL.clayB).lerp(new THREE.Color('#62738a'), c); winM.clayB.color.copy(matL.clayB.color); }
    { const w = q.wd ?? 0, m4 = new THREE.Matrix4(); let n = 0;
      for (const [x, y0, ph] of WD) { const u = ((t * 0.12 + ph) % 1 + 1) % 1, y = y0 + u * 7; if (w < 0.02 || y > -1.5) continue; const s = Math.min(1, w * 1.5) * Math.sin(Math.PI * u); m4.compose(tv.set(x, y, TZ + 12 + 2 * Math.sin(ph * 9)), new THREE.Quaternion(), new THREE.Vector3(s, s * 1.3, s)); wdM.setMatrixAt(n++, m4); }
      wdM.count = n; wdM.instanceMatrix.needsUpdate = true; wdM.visible = n > 0; }
    { const s = sm(q.sink ?? 0); arS.visible = s > 0.02; arS.scale.setScalar(Math.max(0.01, s)); arS.position.y = -9 - 1.5 * ((t * 0.8) % 1) * s; }
    { const s = sm(q.nsink ?? 0); arN.visible = s > 0.02; arN.scale.setScalar(Math.max(0.01, s)); arN.position.y = -9 - 1.5 * ((t * 0.8) % 1) * s; }
    // свинец
    { const l = q.lead ?? 0; LEAD.forEach((o) => { if (o.ord < 0) { const k = sm(l * 4); o.m.visible = k > 0.01; o.m.scale.y = Math.max(0.01, k); return; } const k = sm((l * 1.1 - o.ord) / 0.1); o.m.visible = k > 0.01; o.m.position.y = o.y0 + (1 - k) * 6; }); }
    // буры и выемка грунта
    { const d = q.drill ?? 0, e = q.ext ?? 0;
      DR.forEach((o) => { const k = sm((d * 1.3 - o.ord * 0.3) / 1); o.rig.visible = d > 0.01; o.rig.scale.setScalar(Math.max(0.01, sm(d * 3))); o.tube.visible = k > 0.01; o.tube.scale.y = Math.max(0.01, o.L * k);
        const cv = e * k; o.cav.visible = cv > 0.02; o.cav.scale.setScalar(Math.max(0.01, 0.5 + 0.5 * Math.sin(t * 3 + o.ord * 9)) * Math.min(1, cv * 2)); });
      crumbs.forEach((c) => { const o = DR[c.i], u = ((t * 0.35 + c.k / 5 + c.i * 0.13) % 1 + 1) % 1; c.m.visible = e > 0.05 && o.tube.visible; if (!c.m.visible) return; tv.copy(o.b).lerp(o.a, u); c.m.position.copy(tv); c.m.position.y += 0.05; c.m.scale.setScalar(Math.min(1, e * 2)); });
      const h = sm(e); heap.visible = h > 0.01; heap.scale.set(h, h, h); bucket.visible = d > 0.3; }
    // отвес от верха
    TG.updateMatrixWorld(true);
    { const p = sm(q.plumb ?? 0); topMark.getWorldPosition(tv); const L = Math.max(0.01, tv.y - 0.6) * p; plumbL.position.set(tv.x, tv.y, TZ + 9.6); plumbL.scale.y = L; plumbL.visible = p > 0.01;
      plumbB.position.set(tv.x, tv.y - L, TZ + 9.6); plumbB.visible = p > 0.01; const rl = sm((p - 0.7) / 0.3); ruler.visible = rl > 0.01; ruler.scale.x = Math.max(0.01, (tv.x - TX) * rl); ruler.position.x = TX; }
    { const c = sm(q.closed ?? 0); FEN.visible = c > 0.01; FEN.position.y = -1.4 * (1 - c); }
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
