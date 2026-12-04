// @ts-nocheck
// Мир «Топ-5 самых больших метеоритов» (04.12): ряд вдоль x (1 ед. = 1 м), места 5 → 1 слева направо.
// 5 Бакубирито (Мексика, x=-60): длинный ком на бетонном постаменте под навесом, кактусы, агавы; рядом паркуется машина.
// 4 Армантай (Китай, x=-30): ком на каменном постаменте, срез-пластина с узором кристаллов (поворачивается), юрта, тополя, снежные горы.
// 3 Ганседо (Аргентина, x=0): яма в поле с кратерами, сверху ком земли — «выкапывают» (dig).
// 2 Анигито (Нью-Йорк, x=30): зал музея на подиуме, спереди разрез до скалы, опоры растут вниз (pil); за залом Манхэттен.
// 1 Гоба (Намибия, x=60): плита 2,7×2,7×0,9 м; падение с огненным хвостом (fall), плуг и искры (plow), амфитеатр (amph). Акации, термитник.
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise} from '../kit';

const X5 = -32, X4 = -16, X3 = 0, X2 = 16, X1 = 32, DZ = -10; // DZ — зал музея отодвинут назад
const pit = (x, z) => { const d = Math.hypot(x - X3, z); return -1.5 * sm((3.6 - d) / 1.6); };
const CR = [[-5, -11, 2.2], [5, -14, 2.8], [-2, -22, 3.2], [6, -25, 2.4], [-6, -30, 2.0]];
const craters = (x, z) => { let h = 0; for (const [cx, cz, r] of CR) { const d = Math.hypot(x - cx, z - cz) / r; h += d < 1 ? -0.55 * (1 - d * d) : d < 1.4 ? 0.22 * Math.sin((d - 1) / 0.4 * Math.PI) : 0; } return h; };
const trench = (x, z) => -6.6 * sm((x - X2 + 6.8) / 1.2) * sm((X2 + 6.8 - x) / 1.2) * sm((z - DZ + 1) / 0.2) * sm((6 - z) / 8);
export function S(x, z) { return 0.05 * Math.sin(x * 0.27 + z * 0.19) + 0.9 * sm((-z - 14) / 16) * vnoise(x * 0.06, 2, z * 0.06) + pit(x, z) + (Math.abs(x) < 9.5 ? craters(x, z) : 0) + (x > X2 - 8 && x < X2 + 8 && z > DZ - 1.1 ? trench(x, z) : 0); }
const HB = {x: X1, z: 0, y: 0.26}; // Гоба: центр плиты
export const T = {
  m5: [X5, 1.6, 0], car5: [X5 + 0.5, 1.0, 3.2], m4: [X4, 2.0, 0], slice: [X4 + 2.6, 1.5, 1.8], yurt: [X4 - 9, 2.5, -12], m3: [X3, -0.2, 0], cr3: [5, 0.1, -14],
  m2: [X2, 3.0, 1.2 + DZ], pil: [X2 - 1.6, -3.5, 4.1 + DZ], rock2: [X2 + 4, -5.2, 4.1 + DZ], m1: [X1, 0.8, 0], gr1: [X1 + 2.2, 0.05, 2.6], plow: [X1 + 2.4, 0.6, 0.4], amph: [X1 - 5, 1.2, -4],
};
export const CAMS = {
  hook: {pos: [25, 2.4, 13], look: [33, 5.5, -2], fov: 40},
  hook2: {pos: [27.5, 2.6, 9.5], look: [32.3, 0.9, 0], fov: 36},
  m5: {pos: [-27, 3.2, 11.5], look: [-32, 1.2, 0.5], fov: 36},
  m4b: {pos: [-11.5, 2.8, 9.5], look: [-14.8, 1.6, 0.8], fov: 36},
  m3: {pos: [1.5, 3.8, 11.5], look: [-0.5, 0.0, 0], fov: 36},
  m2: {pos: [21, 6, 12], look: [16, -2.5, -7.5], fov: 40},
  m1: {pos: [27.5, 2.4, 8.5], look: [32.3, 0.6, 0], fov: 36},
  m1b: {pos: [29, 2.0, 7], look: [33.5, 0.6, 0.2], fov: 36},
  wide: {pos: [19, 8, 19], look: [33, 0.8, -2], fov: 40},
  cover: {pos: [26.5, 3.4, 11], look: [32.5, 2.0, -1], fov: 40},
};

export function build(scene, sky) {
  const Kc = makeKit(scene, {met: '#4c4540', metR: '#6a4632', plinth: '#cfc8bb', plinthD: '#a69f93', marble: '#ece6da', schist: '#7d8496', schistD: '#5d6474',
    basement: '#d8cdb8', steelR: '#d0603a', museum: '#e3d6bd', museumD: '#b9a88c', taxi: '#c8483a', canopy: '#f2ede2', cactus: '#5e9a5a', agave: '#7fae8a',
    yurt: '#f1ebdd', yurtR: '#b8473a', poplar: '#d9b14a', poplar2: '#c49a38', mtn: '#a7a9b8', snow: '#f4f6fa', soilH: '#8a6248', acacia: '#7e9a4a', termite: '#b7744a',
    stoneA: '#c98e5c', stoneA2: '#b07a4e', fire: '#ff8a2a', fire2: '#ffd36a', spark: '#ffd56a', plowW: '#8c6440', nyA: '#c8bfb0', nyB: '#9e8f80', nyC: '#b8c0c8', tape: '#ffd23a', dark: '#33302c', dustS: '#e2bd8c', iron: '#454850'});
  const {add, box, cyl, blob, tree, cloud, M} = Kc;
  if (scene.fog) { scene.fog.near = 70; scene.fog.far = 300; }
  // ── земля с цветом по зонам (вершинные цвета)
  { const x0 = -115, x1 = 125, z0 = -85, z1 = 30, st = 0.8, nx = Math.round((x1 - x0) / st), nz = Math.round((z1 - z0) / st), P = [], C = [], I = [];
    const Z = [[-200, '#dcc08a'], [-25, '#dcc08a'], [-22, '#b9bd78'], [-10, '#a9bd72'], [-7, '#97b466'], [7, '#97b466'], [9, '#8dba60'], [22, '#8dba60'], [25, '#d6a062'], [200, '#d6a062']].map(([x, h]) => [x, new THREE.Color(h)]);
    const soil = new THREE.Color('#8a6248'), c = new THREE.Color();
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(x0, x1, i / nx), z = lerp(z0, z1, j / nz), y = S(x, z); P.push(x, y, z);
      let k = 1; while (k < Z.length - 1 && Z[k][0] < x) k++; c.copy(Z[k - 1][1]).lerp(Z[k][1], Math.min(1, Math.max(0, (x - Z[k - 1][0]) / (Z[k][0] - Z[k - 1][0]))));
      c.lerp(soil, sm((-y - 0.25) / 0.6)); c.multiplyScalar(0.94 + 0.08 * vnoise(x * 0.3, 5, z * 0.3)); C.push(c.r, c.g, c.b); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, cc = a + nx + 1, d = cc + 1; I.push(a, cc, b, b, cc, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1})); m.receiveShadow = true; scene.add(m); }
  const grid = (role, x0, x1, z0, z1, f, st) => { const nx = Math.round((x1 - x0) / st), nz = Math.round((z1 - z0) / st), P = [], I = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(x0, x1, i / nx), z = lerp(z0, z1, j / nz); P.push(x, f(x, z), z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return add(g, role, 0, 0, 0, {cast: false}); };
  grid('hillMid', -150, 160, -150, -84, (x, z) => S(x, -84) - 0.3 + 9 * sm((-z - 84) / 40) * (0.55 + 0.45 * Math.sin(x * 0.05 + 0.8)) + vnoise(x * 0.1, 0, z * 0.1), 4);
  grid('hillFar', -260, 260, -300, -150, (x, z) => 7 + 20 * sm((-z - 150) / 90) * (0.55 + 0.45 * Math.sin(x * 0.03 + 2.5)) + 3 * vnoise(x * 0.05, 3, z * 0.05), 8);
  const rock = (r, seed, sx, sy, sz, x, y, z, role = 'met') => add(blob(r, seed, 0.28, 1.5, sx, sy, sz, 2), role, x, y, z, {mat: {metal: 0.25, rough: 0.75}});
  const rust = (x, y, z, r, n, seed) => { const rr = rnd(seed); for (let i = 0; i < n; i++) add(blob(r * (0.3 + rr() * 0.25), seed + i, 0.3, 1.5, 1.2, 0.5, 1.1, 1), 'metR', x + (rr() - 0.5) * r * 1.4, y + (rr() - 0.2) * r * 0.5, z + (rr() - 0.5) * r * 1.2, {cast: false}); };
  const tapes = {};
  const mkTape = (key, a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), g = new THREE.BoxGeometry(1, 0.06, 0.22); g.translate(0.5, 0, 0);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: '#ffd23a'})); m.position.copy(A); m.rotation.y = -Math.atan2(B.z - A.z, B.x - A.x); m.renderOrder = 6; scene.add(m);
    const e0 = box(0.08, 0.36, 0.3, 'dark', A.x, A.y, A.z, {cast: false}); const e1 = box(0.08, 0.36, 0.3, 'dark', B.x, B.y, B.z, {cast: false});
    tapes[key] = (p) => { m.scale.x = Math.max(0.001, L * p); m.visible = e0.visible = p > 0.005; e1.visible = p > 0.98; }; };

  // ── 5. Бакубирито: бетонный постамент, навес, кактусы, агавы, машина
  let car;
  { const x = X5; box(6.4, 0.5, 3.0, 'plinth', x, 0.25, 0, {r: 0.05}); box(6.8, 0.12, 3.4, 'plinthD', x, 0.04, 0, {r: 0.03, cast: false});
    rock(1.0, 11, 2.1, 0.78, 0.95, x, 1.18, 0); rust(x - 0.6, 1.3, 0.6, 0.9, 5, 12);
    const cactus = (cx, cz, h) => { const y = S(cx, cz); cyl(0.28, 0.32, h, 'cactus', cx, y + h / 2, cz, {seg: 8}); add(new THREE.SphereGeometry(0.28, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), 'cactus', cx, y + h, cz);
      for (const [s, hh] of [[-1, 0.45], [1, 0.6]]) { cyl(0.18, 0.18, 0.7, 'cactus', cx + s * 0.55, y + h * hh, cz, {seg: 7, rot: [0, 0, Math.PI / 2]}); cyl(0.18, 0.18, h * 0.35, 'cactus', cx + s * 0.85, y + h * hh + h * 0.17, cz, {seg: 7}); } };
    const agave = (ax, az, s) => { const y = S(ax, az); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; const l = add(new THREE.ConeGeometry(0.12 * s, 1.2 * s, 4), 'agave', ax + Math.cos(a) * 0.25 * s, y + 0.45 * s, az + Math.sin(a) * 0.25 * s); l.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); } };
    const r = rnd(5); for (let i = 0; i < 12; i++) { const cx = x - 12 + r() * 18, cz = lerp(-30, -6, r()); if (Math.abs(cx - x) < 6 && cz > -8) continue; cactus(cx, cz, 2.6 + r() * 2.2); }
    for (let i = 0; i < 10; i++) { const ax = x - 9 + r() * 15, az = lerp(-6, 7, r()); if (Math.abs(ax - x) < 5.5 && az > -4 && az < 4) continue; agave(ax, az, 0.8 + r() * 0.5); }
    car = new THREE.Group(); scene.add(car); const bd = new THREE.Group(); bd.position.y = 0.04; car.add(bd);
    box(3.9, 0.6, 1.72, 'taxi', 0, 0.62, 0, {parent: bd, r: 0.16}); box(2.1, 0.55, 1.56, 'taxi', -0.25, 1.15, 0, {parent: bd, r: 0.16});
    for (const s of [-1, 1]) box(1.8, 0.4, 0.04, 'glassDark', -0.25, 1.17, s * 0.785, {parent: bd, r: 0.02, cast: false});
    box(0.04, 0.38, 1.4, 'glassDark', 0.82, 1.17, 0, {parent: bd, r: 0.02, cast: false, rot: [0, 0, 0.5]}); box(0.1, 0.16, 1.6, 'metal', 1.98, 0.42, 0, {parent: bd, r: 0.04});
    for (const s of [-1, 1]) box(0.08, 0.12, 0.3, 'lamp', 1.93, 0.7, s * 0.6, {parent: bd, r: 0.03, cast: false, mat: {emissive: 1, ei: 0.6}});
    for (const wx of [-1.25, 1.25]) for (const s of [-1, 1]) cyl(0.34, 0.34, 0.24, 'tyre', wx, 0.34, s * 0.78, {parent: bd, seg: 12, rot: [Math.PI / 2, 0, 0]});
    mkTape('len5', [x - 2.15, 2.15, 0.9], [x + 2.15, 2.15, 0.9]); }
  // ── 4. Армантай: каменный постамент, пластина-срез на подставке, юрта, тополя, снежные горы
  let slice;
  { const x = X4; box(4.4, 0.7, 3.6, 'stone', x, 0.35, 0, {r: 0.06}); box(4.8, 0.14, 4.0, 'plinthD', x, 0.05, 0, {r: 0.03, cast: false});
    rock(1.3, 21, 1.15, 0.85, 0.95, x, 1.72, 0); rust(x + 0.4, 1.9, 0.7, 1.0, 5, 22);
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d'); c.fillStyle = '#c3c6cb'; c.fillRect(0, 0, 256, 256);
    const rr = rnd(9); c.lineCap = 'butt'; for (const ang of [0, Math.PI / 3, -Math.PI / 3]) for (let k = -6; k <= 6; k++) { const off = k * 42 + (rr() - 0.5) * 16, w = 9 + rr() * 6;
      c.save(); c.translate(128, 128); c.rotate(ang); c.fillStyle = '#868b93'; c.fillRect(-200, off - w / 2, 400, w); c.fillStyle = '#e3e5e8'; c.fillRect(-200, off - w / 2 - 3, 400, 3); c.restore(); }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const sx = X4 + 2.6, sz = 1.8; box(0.7, 0.5, 0.5, 'iron', sx, 0.95, sz, {r: 0.04}); cyl(0.05, 0.05, 0.4, 'iron', sx, 1.35, sz, {seg: 6});
    slice = new THREE.Group(); slice.position.set(sx, 1.95, sz); scene.add(slice);
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 20), [new THREE.MeshStandardMaterial({color: '#5a524c', flatShading: true, roughness: 0.8}), new THREE.MeshStandardMaterial({map: tex, roughness: 0.45, metalness: 0.35}), new THREE.MeshStandardMaterial({map: tex, roughness: 0.45, metalness: 0.35})]);
    face.rotation.x = Math.PI / 2; face.scale.set(1.25, 1, 0.9); face.castShadow = true; slice.add(face);
    // юрта
    const yx = x - 9, yz = -12, yy = S(yx, yz); cyl(2.6, 2.6, 1.8, 'yurt', yx, yy + 0.9, yz, {seg: 16}); add(new THREE.ConeGeometry(2.8, 1.4, 16), 'yurt', yx, yy + 2.5, yz);
    box(0.9, 1.4, 0.1, 'yurtR', yx + 0.6, yy + 0.7, yz + 2.6, {r: 0.02}); cyl(2.62, 2.62, 0.18, 'yurtR', yx, yy + 1.4, yz, {seg: 16, open: true, mat: {side: THREE.DoubleSide}});
    const smk = Kc.smoke(yx, yy + 3.2, yz, 5, 0.6); scene.userData.smk4 = smk;
    const poplar = (px, pz, h, seed) => { const y = S(px, pz); cyl(0.12, 0.2, h * 0.4, 'trunk', px, y + h * 0.2, pz, {seg: 6}); const b = add(blob(0.9, seed, 0.2, 1.4, 0.75, 2.0, 0.75), seed % 2 ? 'poplar' : 'poplar2', px, y + h * 0.62, pz); b.scale.setScalar(h / 6); };
    const r = rnd(44); for (let i = 0; i < 10; i++) { const px = x - 10 + r() * 16, pz = lerp(-34, -18, r()); poplar(px, pz, 6 + r() * 3, 400 + i); }
    for (let i = 0; i < 6; i++) { const mx = x - 44 + i * 16 + r() * 6, mz = -175 - r() * 30, h = 50 + r() * 30, rad = 30 + r() * 12; add(new THREE.ConeGeometry(rad, h, 7), 'mtn', mx, h / 2 - 2, mz, {cast: false, rot: [0, r() * 3, 0]}); add(new THREE.ConeGeometry(rad * 0.38, h * 0.38, 7), 'snow', mx, h - h * 0.19 + 0.6, mz, {cast: false, rot: [0, r() * 3, 0]}); } }
  // ── 3. Ганседо: ком в яме, сверху холм земли (выкапывают), лопата, тачка, деревья Чако
  let mound;
  { rock(1.25, 31, 1.2, 0.8, 1.0, X3, -0.75, 0); rust(X3 - 0.3, -0.5, 0.6, 1.0, 4, 32);
    mound = add(blob(2.3, 33, 0.2, 1.4, 1.25, 0.62, 1.2, 1), 'soilH', X3, -0.4, 0, {cast: false});
    for (const [hx, hz, s] of [[5.2, 1.6, 1.0], [-4.8, -2.2, 0.8]]) add(blob(1.1 * s, 34 + hx, 0.22, 1.4, 1.4, 0.45, 1.1, 1), 'soilH', X3 + hx, S(X3 + hx, hz) + 0.05, hz, {cast: false});
    { const sx = X3 + 4.2, sz = 2.9; const sh = new THREE.Group(); sh.position.set(sx, S(sx, sz) + 0.75, sz); sh.rotation.set(0.25, 0.5, 0.35); scene.add(sh); cyl(0.035, 0.035, 1.5, 'wood', 0, 0.2, 0, {parent: sh, seg: 5}); box(0.26, 0.34, 0.03, 'metal', 0, -0.6, 0, {parent: sh, r: 0.01}); }
    const r = rnd(66); for (let i = 0, n = 0; i < 200 && n < 22; i++) { const tx = lerp(-7, 7, r()), tz = lerp(-36, -6, r()); if (Math.hypot(tx, tz) < 7 || CR.some(([cx, cz, rr]) => Math.hypot(tx - cx, tz - cz) < rr * 1.4)) continue; tree(tx, S(tx, tz) - 0.05, tz, 2.2 + r() * 1.2, 1.0 + r() * 0.4, 600 + i); n++; } }
  // ── 2. Анигито: подиум-зал (задняя и боковые стены с окнами), разрез спереди до скалы, опоры
  const pils = [];
  { const x = X2, xl = X2 - 6, xr = X2 + 6, zb = -8 + DZ, zf = 4 + DZ, top = 1.2;
    box(xr - xl, 0.5, zf - zb, 'marble', x, top - 0.25, (zb + zf) / 2, {r: 0.03});
    box(xr - xl, 3.0, zf - zb, 'basement', x, top - 0.5 - 1.5, (zb + zf) / 2, {r: 0.02, cast: false});
    box(xr - xl, 4.6, zf - zb, 'schist', x, top - 3.5 - 2.3, (zb + zf) / 2, {r: 0.02, cast: false});
    for (const [vx, vy, rz] of [[X2 - 4.5, -4.2, 0.5], [X2 - 1.5, -5.6, 0.35], [X2 + 2.5, -4.6, -0.4], [X2 + 4.5, -6.2, 0.6]]) box(2.2, 0.22, 0.2, 'schistD', vx, vy, zf + 0.08, {r: 0.03, cast: false, rot: [0, 0, rz]});
    box(xr - xl, 0.18, 0.2, 'museumD', x, top - 0.5, zf + 0.08, {r: 0.02, cast: false});
    // стены зала: задняя высокая с окнами-арками, боковые короче
    box(xr - xl, 9, 0.6, 'museum', x, top + 4.5, zb + 0.3, {r: 0.05}); box(xr - xl + 0.6, 0.6, 1.0, 'museumD', x, top + 9.1, zb + 0.4, {r: 0.04});
    for (let i = 0; i < 3; i++) { const wx = xl + 2.0 + i * 4; box(1.7, 4.2, 0.2, 'glass', wx, top + 4.6, zb + 0.66, {r: 0.02, cast: false, mat: {emissive: 1, win: 1, ei: 0.5}}); add(new THREE.CylinderGeometry(0.85, 0.85, 0.2, 12, 1, false, 0, Math.PI), 'glass', wx, top + 6.7, zb + 0.66, {cast: false, rot: [Math.PI / 2, 0, Math.PI / 2], mat: {emissive: 1, win: 1, ei: 0.5}});
      box(0.5, 9, 0.9, 'museumD', xl + 0.25 + i * 4, top + 4.5, zb + 0.45, {r: 0.04}); }
    box(0.5, 9, 0.9, 'museumD', xr - 0.25, top + 4.5, zb + 0.45, {r: 0.04});
    for (const s of [xl + 0.3, xr - 0.3]) box(0.6, 5, 6, 'museum', s, top + 2.5, zb + 3.6, {r: 0.05});
    box(3.4, 0.8, 2.6, 'plinth', x, top + 0.4, 1.0 + DZ, {r: 0.05}); box(3.7, 0.1, 2.9, 'plinthD', x, top + 0.82, 1.0 + DZ, {r: 0.02, cast: false});
    rock(1.3, 41, 1.35, 0.85, 1.0, x, top + 1.85, 1.0 + DZ); rust(x - 0.4, top + 2.1, 1.6 + DZ, 1.0, 5, 42);
    // ограждение-стойки со шнуром
    for (let i = 0; i < 5; i++) cyl(0.04, 0.05, 0.9, 'iron', x - 3 + i * 1.5, top + 0.45, 3.3 + DZ, {seg: 6}); box(6.0, 0.05, 0.05, 'taxi', x, top + 0.8, 3.3 + DZ, {r: 0.01, cast: false});
    // опоры (растут вниз из-под постамента до скалы)
    for (const px of [x - 1.6, x - 0.55, x + 0.55, x + 1.6]) { const g = new THREE.CylinderGeometry(0.2, 0.2, 1, 8); g.translate(0, -0.5, 0); const m = add(g, 'steelR', px, top - 0.02, zf + 0.05, {mat: {emissive: true, ei: 0.25}}); pils.push(m); }
    // Манхэттен за залом: высотки с полосами окон + шпиль
    const r = rnd(77); for (let i = 0; i < 22; i++) { const bx = lerp(9, 24, r()), bz = lerp(-60, -115, r()), w = 6 + r() * 6, h = 28 + r() * 55; const role = ['nyA', 'nyB', 'nyC'][i % 3];
      box(w, h, w, role, bx, h / 2 - 0.3, bz, {r: 0.1, cast: false}); for (let y = 4; y < h - 3; y += 4) box(w + 0.2, 1.2, w + 0.2, 'glassDark', bx, y, bz, {r: 0.05, cast: false}); }
    box(10, 80, 10, 'nyA', 17, 39.7, -95, {cast: false}); for (let y = 5; y < 78; y += 4) box(10.2, 1.2, 10.2, 'glassDark', 17, y, -95, {r: 0.05, cast: false});
    box(7, 18, 7, 'nyA', 17, 89, -95, {cast: false}); box(4.5, 8, 4.5, 'nyA', 17, 102, -95, {cast: false}); cyl(0.4, 1.5, 16, 'metal', 17, 114, -95, {cast: false});
  }
  // ── 1. Гоба: плита, амфитеатр из камня, акации, термитник, плуг
  let hoba, fireb, trail = [], dust = [], sparks = [], plow, amph;
  { hoba = new THREE.Group(); scene.add(hoba); add(blob(1.5, 51, 0.16, 1.2, 0.95, 0.33, 0.95, 2), 'met', 0, 0, 0, {parent: hoba, mat: {metal: 0.25, rough: 0.75}});
    for (const [rx, rz] of [[0.6, 0.5], [-0.7, -0.3], [0.2, -0.8]]) add(blob(0.45, 52 + rx, 0.3, 1.5, 1.3, 0.35, 1.0, 1), 'metR', rx, 0.3, rz, {parent: hoba, cast: false});
    fireb = new THREE.Group(); hoba.add(fireb); add(blob(2.6, 53, 0.25, 1.5, 1, 1, 1, 1), 'fire', 0, 0.2, 0, {parent: fireb, cast: false, mat: {emissive: true, ei: 1.3}}); add(blob(1.4, 54, 0.2, 1.5, 1, 1, 1, 1), 'fire2', 0, 0.5, 0.6, {parent: fireb, cast: false, mat: {emissive: true, ei: 1.5}});
    for (let i = 0; i < 26; i++) trail.push(add(blob(1.3, 60 + i, 0.25, 1.5), i < 4 ? 'fire2' : i < 9 ? 'fire' : 'smoke', 0, 0, 0, {cast: false, recv: false, mat: i < 9 ? {emissive: true, ei: 1.1} : {}}));
    for (let i = 0; i < 10; i++) dust.push(add(blob(0.9, 80 + i, 0.25, 1.5, 1.2, 0.7, 1.2), 'dustS', 0, 0, 0, {cast: false, recv: false}));
    for (let i = 0; i < 10; i++) sparks.push(box(0.09, 0.09, 0.09, 'spark', 0, 0, 0, {cast: false, mat: {emissive: true, ei: 1.6}}));
    plow = new THREE.Group(); plow.scale.setScalar(1.5); scene.add(plow);
    box(3.2, 0.16, 0.16, 'plowW', 1.6, 0.85, 0, {parent: plow, r: 0.03, rot: [0, 0, 0.22]}); box(0.12, 0.9, 0.12, 'plowW', 0.15, 0.45, 0, {parent: plow, r: 0.02, rot: [0, 0, -0.35]});
    const sh = add(new THREE.ConeGeometry(0.28, 0.9, 4), 'iron', -0.15, 0.12, 0, {parent: plow, rot: [0, 0, Math.PI / 2 + 0.2]}); sh.scale.set(1, 1, 0.45);
    for (const s of [-1, 1]) box(1.3, 0.08, 0.08, 'plowW', 3.6, 1.45, s * 0.32, {parent: plow, r: 0.02, rot: [0, s * 0.25, 0.75]});
    mkTape('t1a', [X1 - 1.42, 0.82, 1.6], [X1 + 1.42, 0.82, 1.6]); mkTape('t1b', [X1 + 1.75, 0.82, 1.35], [X1 + 1.75, 0.82, -1.35]);
    amph = new THREE.Group(); scene.add(amph);
    for (let k = 0; k < 3; k++) { const ri = 4.2 + k * 1.3, ro = ri + 1.3, h = 0.45 * (k + 1); const pr = [[ri, 0], [ro, 0], [ro, h], [ri, h], [ri, 0]].map(([a, b]) => new THREE.Vector2(a, b));
      add(new THREE.LatheGeometry(pr, 30, Math.PI * 0.7, Math.PI * 1.55), k % 2 ? 'stoneA2' : 'stoneA', 0, 0, 0, {parent: amph, mat: {side: THREE.DoubleSide}}); }
    amph.position.set(X1, -1.5, 0);
    const acacia = (ax, az, s, seed) => { const y = S(ax, az); Kc.tube([[ax, y, az], [ax + 0.3 * s, y + 1.6 * s, az], [ax + 0.1 * s, y + 2.6 * s, az + 0.2]], 0.14 * s, 'trunk', {n: 8, rs: 6});
      const c = add(blob(1.4 * s, seed, 0.2, 1.4, 1.9, 0.38, 1.6), 'acacia', ax + 0.1 * s, y + 2.85 * s, az + 0.2); void c; };
    const r = rnd(88); for (let i = 0, n = 0; i < 200 && n < 16; i++) { const ax = lerp(X1 - 8, X1 + 32, r()), az = lerp(-40, -8, r()); acacia(ax, az, 1.2 + r() * 0.6, 900 + i); n++; }
    for (const [ax, az] of [[X1 - 7, -6], [X1 + 13, -3]]) acacia(ax, az, 1.5, 990 + ax);
    { const tx = X1 + 9, tz = -5, y = S(tx, tz); add(new THREE.ConeGeometry(0.8, 2.8, 7), 'termite', tx, y + 1.35, tz); add(new THREE.ConeGeometry(0.35, 1.4, 6), 'termite', tx + 0.6, y + 0.65, tz + 0.2); }
    for (let i = 0; i < 9; i++) { const gx = lerp(X1 - 7, X1 + 12, r()), gz = lerp(-6, 8, r()); if (Math.hypot(gx - X1, gz) < 8) continue; add(blob(0.35 + r() * 0.3, 950 + i, 0.3, 1.5, 1.2, 0.6, 1.1, 0), 'stoneA2', gx, S(gx, gz) + 0.1, gz, {cast: false}); } }
  // кусты и камни в промежутках между местами (чтобы перелёты не шли по пустой траве)
  { const r = rnd(123); for (const gx of [-24, -8, 8, 24]) for (let i = 0; i < 5; i++) { const bx = gx + (r() - 0.5) * 7, bz = lerp(-7, 1.5, r()), y = S(bx, bz);
      if (gx === 24 || gx === -24) add(blob(0.5 + r() * 0.4, 130 + i + gx, 0.3, 1.5, 1.2, 0.6, 1.1, 0), gx > 0 ? 'stoneA2' : 'plinthD', bx, y + 0.12, bz, {cast: false});
      add(blob(0.7 + r() * 0.5, 140 + i + gx, 0.2, 1.5, 1.2, 0.75, 1.1, 1), gx > 20 ? 'acacia' : gx < -20 ? 'agave' : 'leaf', bx + 0.9, y + 0.35, bz - 0.6); } }
  const clouds = [cloud(sky, -70, 46, -100, 3.6, 61), cloud(sky, -25, 50, -110, 3.8, 62), cloud(sky, 20, 44, -95, 3.0, 63), cloud(sky, 65, 48, -105, 3.6, 64), cloud(sky, 95, 42, -90, 2.8, 65)];

  // q: fall (0–0.75 полёт, 0.75–1 пыль), car5 — машина паркуется, len5 — рулетка, cut4 — пластина разворачивается,
  //    dig — ком земли уходит, pil — опоры растут вниз, tape1 — рулетки Гобы, plow — плуг (подъезд/удар/назад), amph — амфитеатр
  const A = new THREE.Vector3(X1 + 22, 30, -30), B = new THREE.Vector3(X1, HB.y, 0);
  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    scene.userData.smk4?.(t, 1);
    { const f = q.fall ?? 1, u = Math.min(1, f / 0.75), e = 1 - (1 - u) * (1 - u) * 0.0 , fl = u < 1;
      const P = new THREE.Vector3().lerpVectors(A, B, u * u * 0.35 + u * 0.65);
      hoba.position.copy(P); hoba.rotation.set(fl ? 0.4 * (1 - u) : 0, fl ? 2 * (1 - u) : 0.3, fl ? 0.3 * (1 - u) : 0); void e;
      fireb.visible = fl && f > 0.001; fireb.scale.setScalar(fl ? 0.6 + 0.6 * (1 - u) : 0.01);
      const dir = new THREE.Vector3().subVectors(A, B).normalize();
      trail.forEach((m, i) => { const k = (i + 1) / trail.length, d = k * 30 * Math.min(1, u * 3 + 0.05); m.position.copy(P).addScaledVector(dir, d); m.position.x += Math.sin(i * 1.7) * 0.6 * k;
        const fade = fl ? 1 : 1 - sm((f - 0.75) / 0.05); m.scale.setScalar((1.0 + 1.6 * k) * fade * (fl ? 1 : 1)); m.visible = f > 0.001 && fade > 0.02; });
      const du = (f - 0.75) / 0.25; dust.forEach((m, i) => { const a = i / dust.length * Math.PI * 2, rr = 1.9 + 3.6 * sm(du); m.position.set(X1 + Math.cos(a) * rr, 0.3 + 0.6 * sm(du), Math.sin(a) * rr * 0.8);
        const o = du > 0 && du < 1 ? Math.sin(Math.PI * du) : 0; m.scale.setScalar(0.15 + 0.45 * o); m.visible = false; void o; }); }
    { const c = sm(q.car5 ?? 1); car.position.set(X5 + 0.3 + 16 * (1 - c), S(X5, 3.3) + 0.02, 3.3); car.rotation.y = Math.PI; }
    tapes.len5(sm(q.len5 ?? 0));
    slice.rotation.y = -Math.PI / 2 * (1 - sm(q.cut4 ?? 1)) + 0.25;
    { const d = sm(q.dig ?? 1); mound.scale.set(1 - 0.9 * d, Math.max(0.02, 1 - d), 1 - 0.9 * d); mound.position.y = -0.4 - 0.9 * d; mound.visible = d < 0.97; }
    { const p = sm(q.pil ?? 0); pils.forEach((m) => { m.scale.y = Math.max(0.001, 7.2 * p); m.visible = p > 0.005; }); }
    { const p = q.plow ?? 0, ap = sm(p / 0.5), bk = sm((p - 0.62) / 0.38); const xEdge = X1 + 1.55;
      plow.position.set(xEdge + 14 * (1 - ap) + 16 * bk, S(X1 + 3, 0.4) + 0.02, 0.4); plow.visible = p > 0.001 && bk < 0.995;
      const sp = (p - 0.48) / 0.16; sparks.forEach((m, i) => { const a = -1.2 + i * 0.27, s = Math.min(1, Math.max(0, sp)); m.position.set(xEdge + 0.1 + Math.cos(a) * 1.6 * s, 0.35 + 1.4 * s - 1.8 * s * s, 0.4 + Math.sin(a) * 1.2 * s); m.visible = sp > 0 && sp < 1; }); }
    tapes.t1a(sm(q.tape1 ?? 0)); tapes.t1b(sm((q.tape1 ?? 0) * 1.4 - 0.4));
    amph.position.y = -1.5 * (1 - sm(q.amph ?? 0)) + 0.01; amph.visible = (q.amph ?? 0) > 0.002;
  };
  animate({t: 0});
  return {animate, T, wins: Kc.wins, lamps: Kc.lamps};
}
