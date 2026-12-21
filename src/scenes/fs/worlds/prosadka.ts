// @ts-nocheck
// Мир «Топ-5 мест, где земля ушла вниз» (21.12, «Хм, интересно!»). Пять мест, каждое в начале координат, видно одно — q.pl:
// 5 Венеция, 4 Джакарта, 3 Лонг-Бич, 2 Сан-Хоакин, 1 Мехико. Срез по z = 0, земля за ним (−z).
// q: d — просадка в метрах (у каждого места своя), dry — сколько воды/нефти выкачано 0..1, pump — насос качает,
//    fl — вода на площади (Венеция), wall — стена растёт (Джакарта), inj — закачка воды (Лонг-Бич), rel — Ангел отстал от земли 0..1, gh — пунктир прежнего уровня
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 3;
export const SKYFOLLOW = true;
const cl = (x) => Math.min(1, Math.max(0, x));

export const T = {
  clay0: [4, -14, 0.2], j0: [6, 1.2, 0.5],
  street: [8, 0, 0.5], clay: [5, -22, 0.2], steps: [5, -10.4, -10.5], angel: [0, 26, -19], well: [-9, -4, 0.8],
  pole: [2, 0, -2.4], p25: [2, 0.95, -2], p77: [2, -9, -2], field: [-6, -9, -2], oil: [6, -26, 0.2], inj: [9, -6, 0.8], lbline: [0, 0, 0.5],
  sea: [-7, 0, -1], wall: [-2.2, 2.6, 0.2], jstreet: [6, -2.8, -1], mosque: [-12, 5, -24], sq: [0, 1.4, -14], camp: [-11, 30, -40],
};
export const CAMS = {
  m1: {pos: [30, 20, 50], look: [0, -1, -17], fov: 50}, m2: {pos: [6, 0, 46], look: [0, -13, -4], fov: 50}, m3: {pos: [-6, -8, 40], look: [0, -17, -2], fov: 50},
  m4: {pos: [18, 6, 34], look: [0, -4, -19], fov: 46}, m5: {pos: [12, 0, 22], look: [0, -6, -19], fov: 46}, m6: {pos: [-26, 16, 54], look: [0, 0, -17], fov: 50}, m7: {pos: [-10, 24, 62], look: [0, 0, -17], fov: 50},
  s1: {pos: [9, 6, 26], look: [1, -1, -4], fov: 50}, s2: {pos: [-3, -1, 25], look: [1, -4.5, -3], fov: 50}, s3: {pos: [-8, 2, 30], look: [1, -4, -4], fov: 50},
  l1: {pos: [26, 18, 54], look: [0, -4, -14], fov: 50}, l2: {pos: [6, 6, 52], look: [0, -11, -8], fov: 50}, l3: {pos: [-14, 2, 48], look: [0, -14, -6], fov: 50}, l4: {pos: [-22, 12, 50], look: [0, -8, -10], fov: 50},
  j1: {pos: [14, 13, 34], look: [-1, 0, -8], fov: 48}, j2: {pos: [5, 6, 31], look: [-1, -1, -6], fov: 48}, j3: {pos: [-6, 5, 28], look: [-1, -0.6, -6], fov: 48},
  v1: {pos: [26, 14, 38], look: [-2, 12, -26], fov: 50}, v2: {pos: [12, 15, 26], look: [-2, 8, -28], fov: 50}, v3: {pos: [3, 17, 20], look: [-2, 5, -30], fov: 50},
  m8: {pos: [2, 2, 48], look: [0, -9, -6], fov: 50}, m9: {pos: [5, -4, 44], look: [0, -14, -4], fov: 50}, m4b: {pos: [15, 3, 26], look: [0, -5, -19], fov: 46},
  m10: {pos: [-28, 10, 52], look: [0, -4, -17], fov: 50}, m11: {pos: [-14, 5, 52], look: [-1, -7, -12], fov: 50}, m12: {pos: [-10, 0, 46], look: [-2, -10, -6], fov: 50}, m3b: {pos: [2, -4, 44], look: [0, -16, -4], fov: 50},
  s1b: {pos: [5, 4, 26], look: [1, -2, -4], fov: 50}, l1b: {pos: [16, 14, 56], look: [0, -5, -13], fov: 50}, j2b: {pos: [3, 5, 29], look: [-1, -1.4, -6], fov: 48}, v4: {pos: [-5, 16, 16], look: [-1, 5, -32], fov: 50},
  cover: {pos: [22, 14, 56], look: [0, -2, -16], fov: 50},
};

export function build(scene, sky) {
  const K = makeKit(scene, {clayS: '#a98a78', clayD: '#8f7363', clayW: '#7f9db0', silt: '#d8b98a', conc: '#d9d3c6', gold: '#f2b632', jac: '#a585d6', yell: '#FFD54A', oilD: '#2b2a30', tile: '#d9654a', pave: '#d8cfc0', pink: '#f0c3b0', newst: '#ffd98a', oilS: '#6b5a4c', crop: '#7fb256', cropY: '#dfc668', hull: '#c8483a', lagoon: '#3f9fae', camp: '#c98467', campD: '#b06f55', volc: '#8fa3bd', sea: '#2f8fc0', bedS: '#c9ab7c'});
  const {add, box, cyl, cloud, M, blob} = K;
  const sun = scene.children.find((o) => o.isDirectionalLight && o.castShadow);
  if (sun) { const c = sun.shadow.camera; c.left = -75; c.right = 75; c.top = 75; c.bottom = -75; c.near = 1; c.far = 700; c.updateProjectionMatrix(); sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.1; }
  if (scene.fog) { scene.fog.near = 120; scene.fog.far = 560; }
  const PL = {}; for (const k of [1, 2, 3, 4, 5]) { const g = new THREE.Group(); scene.add(g); PL[k] = g; }
  const o4 = new THREE.Matrix4(), qz = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), tmp = new THREE.Color();
  const put = (im, i, e) => { const s = Array.isArray(e[3]) ? e[3] : [e[3], e[3], e[3]]; o4.compose(v3.set(e[0], e[1], e[2]), qz.setFromAxisAngle(UP, e[4] || 0), s3.set(s[0], s[1], s[2])); im.setMatrixAt(i, o4); };
  const inst = (parent, geo, role, list, o = {}) => { const im = new THREE.InstancedMesh(geo, o.material || M(role, o.mat || {}), list.length); list.forEach((e, i) => { put(im, i, e); if (o.colors) im.setColorAt(i, tmp.set(o.colors[Math.floor(hash3(i, 3, 7) * o.colors.length)])); }); im.castShadow = o.cast !== false; im.receiveShadow = true; im.frustumCulled = false; parent.add(im); im.userData.list = list; return im; };
  const winTex = (() => { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 128); for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) { g.fillStyle = hash3(i, j, 2) > 0.3 ? '#5f87a6' : '#86aec6'; g.fillRect(4 + i * 15, 6 + j * 21, 10, 13); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const towerM = new THREE.MeshStandardMaterial({map: winTex, roughness: 1, flatShading: true});
  const boxG = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), wallG = new THREE.BoxGeometry(1, 0.7, 0.8).translate(0, 0.35, 0);
  const roofG = (() => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 0.42); s.closePath(); const g = new THREE.ExtrudeGeometry(s, {depth: 1.14, bevelEnabled: false}); g.rotateY(Math.PI / 2); g.translate(-0.57, 0.7, 0); return g; })();
  const crownG = blob(1, 5, 0.2, 1.4, 1, 1.1, 1, 1), trunkG = new THREE.CylinderGeometry(0.12, 0.18, 1, 6).translate(0, 0.5, 0), dropG = new THREE.SphereGeometry(0.5, 12, 8);
  const plane = (parent, role, x0, x1, z0, z1, y, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), M(role, o)); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; parent.add(m); return m; };
  const trees = (parent, list, role) => { inst(parent, trunkG, 'trunk', list.map(([x, y, z, s]) => [x, y, z, [s, s * 1.3, s]])); inst(parent, crownG, role, list.map(([x, y, z, s], i) => [x, y + s * 1.9, z, s, i])); };

  // ═════ срез: слои, сжимаемый пласт [cb, ct] с каплями; g(y) — куда уходит точка при просадке d
  const NC = 90;
  const sect = (parent, {tops, roles, ct, cb, X0, X1, n = 90, drop = 'cold', w = 0.4, dx = 16, y0 = 0, s0 = 0.9}) => {
    const g = (y, d) => (y >= ct ? y - d : y <= cb ? y : cb + (y - cb) * (ct - d - cb) / (ct - cb));
    const strips = roles.map((r) => { const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NC * 18), 3)); const nn = new Float32Array(NC * 18); for (let i = 2; i < nn.length; i += 3) nn[i] = 1; ge.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); const m = new THREE.Mesh(ge, M(r, {smooth: true})); m.frustumCulled = false; m.receiveShadow = false; parent.add(m); return m; });
    const xs = []; for (let i = 0; i <= NC; i++) { const u = i / NC; xs.push(X0 + (X1 - X0) * u); }
    const T_ = [...tops, -130], yb = (k, x, d) => g(T_[k] + (k ? w * Math.sin(x * 0.21 + k * 1.7) + w * 0.6 * Math.sin(x * 0.53 + k) : 0), d);
    const r = rnd(17), L = []; for (let i = 0; i < n; i++) { const v = (i + 0.5) / n; L.push({x: lerp(Math.max(X0 + 1, -dx), Math.min(X1 - 1, dx), r()), v: cb + 1.1 + (ct - cb - 2.2) * ((i * 0.618) % 1), s: s0 * (0.7 + 0.6 * r()), o: r()}); }
    const dI = inst(parent, dropG, drop, L.map((e) => [e.x, e.v, 0.1, e.s]), {cast: false, mat: {smooth: true, emissive: 1, ei: 0.18}});
    const pb = []; for (let i = 0; i < 70; i++) { const y = lerp(cb - 1, cb - 26, r()); pb.push([(r() - 0.5) * 70, y, 0.05, [0.5 + r() * 0.9, 0.35 + r() * 0.5, 0.12], 0]); } inst(parent, blob(0.6, 9, 0.2, 1.5, 1, 1, 1, 0), 'pebble', pb.filter((e) => e[0] > X0 + 1 && e[0] < X1 - 1), {cast: false});
    return {g, upd: (d, dry, refill = 0) => {
      strips.forEach((m, k) => { const p = m.geometry.attributes.position; for (let i = 0; i < NC; i++) { const a = xs[i], b = xs[i + 1], a0 = yb(k + 1, a, d), b0 = yb(k + 1, b, d), a1 = yb(k, a, d), b1 = yb(k, b, d); [[a, a0], [b, b0], [b, b1], [a, a0], [b, b1], [a, a1]].forEach(([x, y], j) => p.setXYZ(i * 6 + j, x, y, 0)); } p.needsUpdate = true; });
      L.forEach((e, i) => { const k = Math.max(1 - sm((dry * 1.5 - e.o * 0.9) / 0.5), sm((refill * 1.5 - e.o) / 0.5)), s = Math.max(0.001, e.s * k); put(dI, i, [e.x, g(e.v, d), 0.1, [s, s * 1.15, s * 0.35], 0]); }); dI.instanceMatrix.needsUpdate = true;
    }};
  };
  // труба-скважина на срезе: стенки + столб жидкости со стрелками; стоит неподвижно, земля уходит вниз
  const well = (parent, x, top, bot, role, dir = 1, R = 0.55, head = true) => {
    const g = new THREE.Group(); g.position.set(x, 0, 0.7); parent.add(g); const H = top - bot, cy = (top + bot) / 2;
    for (const s of [-1, 1]) box(R * 0.45, H, R * 1.4, 'casing', s * R * 1.15, cy, 0, {parent: g, r: 0.02}); const fil = box(R * 1.9, H, R * 0.8, role, 0, cy, -0.1, {parent: g, r: 0.02, cast: false}); fil.userData.on = fil.material;
    if (head) { box(R * 4, R * 1.1, R * 2, 'red', 0, top + R * 0.4, 0, {parent: g}); cyl(R * 0.8, R * 0.8, R * 2.4, 'casing', 0, top + R * 2, 0, {parent: g}); box(R * 3.4, R * 0.7, R * 0.9, 'casing', R * 2.8, top + R * 0.5, 0, {parent: g}); }
    const ar = []; const sh = new THREE.Shape(); sh.moveTo(-R * 0.7, 0); sh.lineTo(0, R * 1.1 * dir); sh.lineTo(R * 0.7, 0); sh.lineTo(R * 0.7, -R * 0.55 * dir); sh.lineTo(0, R * 0.5 * dir); sh.lineTo(-R * 0.7, -R * 0.55 * dir); sh.closePath(); const ge = new THREE.ShapeGeometry(sh), mt = new THREE.MeshBasicMaterial({color: '#ffffff', side: THREE.DoubleSide});
    const N = Math.round(H / (R * 4.5)); for (let i = 0; i < N; i++) { const m = new THREE.Mesh(ge, mt); m.position.z = R * 0.45; g.add(m); ar.push(m); }
    return (t, on, dry0 = false) => { fil.material = dry0 && on < 0.5 ? M('dark') : fil.userData.on; ar.forEach((m, i) => { m.visible = on > 0.5; const u = (((i / N + dir * t * 3.2 / H) % 1) + 1) % 1; m.position.y = bot + 0.6 + u * (H - 1.4); }); };
  };
  const ghost = (parent, X, y, step = 2, th = 0.26) => { const g = new THREE.Group(); parent.add(g); for (let x = -X; x <= X; x += step) box(step * 0.6, th, th, 'yell', x, y, 0.5, {parent: g, cast: false, mat: {emissive: 1, ei: 0.5}, r: 0.02}); return g; };
  const ruler = (parent, x, y0, H, step, w = 0.35) => { const g = new THREE.Group(); parent.add(g); box(w, H, w, 'yell', x, y0 - H / 2, 1.1, {parent: g, cast: false, mat: {emissive: 1, ei: 0.4}}); const tk = []; for (let y = 0; y <= H + 0.01; y += step) tk.push(box(w * 4.5, w * 0.8, w, 'yell', x - w * 2, y0 - y, 1.1, {parent: g, cast: false, mat: {emissive: 1, ei: 0.4}})); const bar = g.children[0]; return (d) => { const k = Math.min(H, Math.max(0.01, d)); bar.scale.y = k / H; bar.position.y = y0 - k / 2; g.visible = d > 0.25; tk.forEach((m, i) => { m.visible = i * step <= d + 0.05; }); }; };
  // холмы — кольцо вокруг мира (плоская полоса обрезалась дальней плоскостью камеры в облётах)
  const hills = (parent, z, h, role, seed) => { const R = Math.abs(z), N = 120, P = [], I = []; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, x = Math.sin(a), y = h * (0.35 + 0.9 * vnoise(x * 5 + 60, seed, Math.cos(a) * 5 + 60)); P.push(x * R, -40, Math.cos(a) * R, x * R, y, Math.cos(a) * R); if (i < N) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, M(role, {smooth: true}).clone()); m.material.side = THREE.DoubleSide; m.frustumCulled = false; parent.add(m); return m; };

  // ═════ №1 Мехико: 1 ед. = 1 м
  const P1 = PL[1], G1 = new THREE.Group(); P1.add(G1);
  const S1 = sect(P1, {tops: [0, -0.8, -3.2, -9, -15, -22, -29, -36, -52], roles: ['asphalt', 'soil', 'clayS', 'clayD', 'clayS', 'clayD', 'silt', 'rock', 'deep'], ct: -3.4, cb: -29, X0: -90, X1: 90, n: 330, dx: 50, s0: 1.35});
  plane(G1, 'pave', -330, 330, -440, 0, 0); box(18, 0.3, 380, 'asphalt', 0, 0.1, -222, {parent: G1, cast: false, r: 0.02}); box(330, 0.3, 10, 'asphalt', 0, 0.12, -19, {parent: G1, cast: false, r: 0.02});
  cyl(17.6, 17.6, 0.5, 'asphalt', 0, 0.05, -19, {parent: G1, seg: 40}); cyl(13, 13, 0.6, 'grass', 0, 0.22, -19, {parent: G1, seg: 40}); cyl(11.6, 11.6, 0.5, 'pave', 0, 0.36, -19, {parent: G1, seg: 40});
  for (const s of [-1, 1]) box(4.4, 0.4, 360, 'grass', s * 12.5, 0.15, -222, {parent: G1, cast: false, r: 0.02});
  for (let i = 0; i < 22; i++) box(0.4, 0.06, 4, 'white', 0, 0.3, -48 - i * 9, {parent: G1, cast: false, r: 0.01});
  { const r = rnd(4), A = [], J = []; for (let i = 0; i < 26; i++) for (const s of [-1, 1]) (i % 2 ? A : J).push([s * (12.5 + (r() - 0.5)), 0.3, -44 - i * 8.5, 2.1 + r() * 0.7]); for (const [x, z, k] of [[-19, -4, 0], [21, -5, 1], [-26, -5, 1], [29, -4, 0], [-22, -34, 1], [22, -34, 0]]) (k ? J : A).push([x, 0.1, z, 2.0]); trees(G1, A, 'leaf'); trees(G1, J, 'jac');
    const B = []; for (const s of [-1, 1]) { for (let i = 0; i < 22; i++) B.push([s * (25 + r() * 3), 0, -34 - i * 12, [11 + r() * 3, 10 + r() * 14 + (i > 5 ? r() * r() * 46 : 0), 9 + r() * 2.4], 0]); for (let i = 0; i < 46; i++) B.push([s * (42 + r() * 90), 0, -34 - r() * 260, [10 + r() * 6, 7 + r() * 16, 10 + r() * 6], 0]); for (const x of [34, 48]) B.push([s * x, 0, -7, [11, 8 + r() * 6, 10], 0]); }
    inst(G1, boxG, 'white', B, {material: towerM, colors: ['#f7e3c8', '#f2b8a0', '#f6d27a', '#a9d3cf', '#eab0b8', '#fff4e2', '#d8e0ea']}); inst(G1, boxG, 'white', B.map((e) => [e[0], e[3][1], e[2], [e[3][0] * 1.04, 0.7, e[3][2] * 1.04], 0]), {colors: ['#e0d6c6', '#d9a890', '#c9d6d4']}); }
  const carC = ['#d84a3a', '#3f8fc4', '#fbf6ec', '#FFD54A', '#5fae7a'], CR = [], cr0 = []; for (let i = 0; i < 26; i++) cr0.push([0, 0, 0, 1]);
  const carB = inst(G1, new THREE.BoxGeometry(1.8, 0.9, 4), 'white', cr0, {colors: carC}), carT = inst(G1, new THREE.BoxGeometry(1.5, 0.7, 2.1), 'glassDark', cr0);
  // Ангел: ступени (9 старых + 14 новых под ними), постамент, колонна, золотая крылатая фигура
  const AN = new THREE.Group(); AN.position.set(0, 0, -19); P1.add(AN);
  for (let i = 0; i < 23; i++) { const R = 4.3 + i * 0.31; cyl(R, R, 0.262, i < 9 ? 'stone' : 'newst', 0, 9 * 0.26 - 0.13 - i * 0.26 + 0.4, 0, {parent: AN, seg: 36, cast: i % 4 === 0}); }
  { const y = 9 * 0.26 + 0.4; box(5, 3.2, 5, 'wall', 0, y + 1.6, 0, {parent: AN}); box(5.6, 0.5, 5.6, 'stone', 0, y + 3.3, 0, {parent: AN}); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { box(1.4, 1.8, 1.4, 'stone', a * 2.9, y + 0.9, b * 2.9, {parent: AN}); add(blob(0.75, 3, 0.15, 1.4, 1, 1.3, 1, 1), 'gold', a * 2.9, y + 2.5, b * 2.9, {parent: AN}); }
    cyl(1.5, 1.7, 1.2, 'stone', 0, y + 4.1, 0, {parent: AN, seg: 20}); cyl(1.15, 1.35, 21, 'wall', 0, y + 15, 0, {parent: AN, seg: 20}); for (let i = 0; i < 4; i++) cyl(1.42, 1.42, 0.45, 'gold', 0, y + 7 + i * 4.6, 0, {parent: AN, seg: 20}); cyl(2.1, 1.2, 1.7, 'gold', 0, y + 26.2, 0, {parent: AN, seg: 20}); box(3.6, 0.5, 3.6, 'stone', 0, y + 27.3, 0, {parent: AN}); cyl(0.9, 1.2, 1.6, 'stone', 0, y + 28.3, 0, {parent: AN, seg: 16});
    const f = new THREE.Group(); f.position.set(0, y + 29.1, 0); f.scale.setScalar(1.25); AN.add(f); const gm = {emissive: 1, ei: 0.16};
    cyl(0.34, 0.95, 2.6, 'gold', 0, 1.3, 0, {parent: f, seg: 10, mat: gm}); cyl(0.42, 0.34, 1.2, 'gold', 0, 3.1, 0, {parent: f, seg: 10, mat: gm}); add(new THREE.SphereGeometry(0.36, 10, 8), 'gold', 0, 4.05, 0, {parent: f, mat: gm}); cyl(0.12, 0.15, 1.7, 'gold', 0.72, 4.3, 0.1, {parent: f, rot: [0, 0, -0.55], mat: gm}); add(new THREE.TorusGeometry(0.42, 0.11, 6, 14), 'gold', 1.25, 5.3, 0.1, {parent: f, mat: gm}); cyl(0.12, 0.15, 1.3, 'gold', -0.7, 3.0, 0.2, {parent: f, rot: [0, 0, -0.7], mat: gm});
    for (const s of [-1, 1]) { const w = new THREE.Shape(); w.moveTo(0, 0); w.quadraticCurveTo(1.3, 1.9, 3.3, 2.5); w.quadraticCurveTo(3.0, 0.9, 1.9, -0.1); w.quadraticCurveTo(1.1, -1.0, 0.1, -0.9); w.closePath(); const e = new THREE.ExtrudeGeometry(w, {depth: 0.16, bevelEnabled: false}); const m = add(e, 'gold', 0, 3.2, -0.45, {parent: f, mat: Object.assign({}, gm)}); m.scale.x = s; m.material = m.material.clone(); m.material.side = THREE.DoubleSide; } }
  // вулкан и горы — стоят на месте
  hills(P1, -400, 34, 'hillFar', 3); { const v = add(new THREE.ConeGeometry(120, 105, 11, 1).scale(1, 1, 0.04), 'volc', 60, 40, -378, {parent: P1, cast: false}), s = new THREE.Shape(); s.moveTo(0, 93.5); s.lineTo(-41, 57.5); s.lineTo(-27, 63); s.lineTo(-15, 55); s.lineTo(-3, 62); s.lineTo(12, 53); s.lineTo(24, 63); s.lineTo(41, 57.5); s.closePath(); add(new THREE.ShapeGeometry(s), 'snow', 60, 0, -370, {parent: P1, cast: false}); }
  const w1 = well(P1, -9, 1.4, -26, 'cold', 1, 0.6), gh1 = ghost(P1, 44, 0), ru1 = ruler(P1, 9.5, 0, 12, 2);

  // ═════ №2 Сан-Хоакин
  const P2 = PL[2], G2 = new THREE.Group(); P2.add(G2);
  const S2 = sect(P2, {tops: [0, -0.8, -2.6, -6, -10, -14, -18, -30], roles: ['soil', 'silt', 'clayS', 'clayD', 'clayS', 'clayD', 'silt', 'rock'], ct: -2.8, cb: -17.8, X0: -60, X1: 60, n: 210, dx: 24, s0: 0.75, w: 0.25});
  plane(G2, 'soil', -330, 330, -440, 0, 0);
  for (let i = -26; i <= 26; i++) { if (Math.abs(i * 2.4 - 0) < 0.1) continue; const x = i * 2.4 + 1; box(1.3, 0.75, 60, i % 6 < 3 ? 'crop' : 'cropY', x, 0.3, -38.5, {parent: G2, r: 0.1}); }
  plane(G2, 'cropY', -330, 330, -200, -74, 0.25); { const A = [], r = rnd(6); for (let i = 0; i < 90; i++) A.push([(r() - 0.5) * 220, 0.2, -76 - r() * 60, 2 + r()]); trees(G2, A, 'leaf'); }
  { const h = new THREE.Group(); h.position.set(-7.5, 0, -12); h.scale.setScalar(0.9); G2.add(h); plane(h, 'silt', -7, 6, -10, 8, 0.12); // амбар
    box(6, 4, 7, 'hull', 0, 2, -2, {parent: h}); const s = new THREE.Shape(); s.moveTo(-3.3, 0); s.lineTo(3.3, 0); s.lineTo(2.1, 1.9); s.lineTo(0, 2.8); s.lineTo(-2.1, 1.9); s.closePath(); add(new THREE.ExtrudeGeometry(s, {depth: 7, bevelEnabled: false}), 'hull', 0, 4, -5.5, {parent: h}); for (const e of [-1, 1]) { const a = box(2.6, 0.2, 7.8, 'roof', e * 2.85, 4.95, -2, {parent: h}); a.rotation.z = -e * 1.0; const b = box(2.6, 0.2, 7.8, 'roof', e * 1.1, 6.45, -2, {parent: h}); b.rotation.z = -e * 0.42; }
    box(2.4, 2.8, 0.15, 'white', 0, 1.4, 1.56, {parent: h}); box(2.0, 2.4, 0.15, 'brick', 0, 1.25, 1.64, {parent: h}); box(1.3, 1.1, 0.15, 'white', 0, 4.9, 1.56, {parent: h}); }
  { cyl(0.17, 0.2, 13.4, 'wood', 2, -4.8, -2.4, {parent: P2}); const sign = (y, s, hot) => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = hot ? '#FFD54A' : '#fbf6ec'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#3b2a1c'; g.lineWidth = 10; g.strokeRect(5, 5, 246, 118); g.fillStyle = '#3b2a1c'; g.font = 'bold 92px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 128, 68); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.35, 0.14), new THREE.MeshStandardMaterial({map: t, roughness: 1})); m.position.set(2, y, -2.05); m.castShadow = true; P2.add(m); return m; }; P2.userData.sg = [[sign(0.95, '1925', true), 0.95], [sign(-3.9, '1955'), -3.9], [sign(-7.6, '1977'), -7.6]]; }
  for (let i = 0; i < 7; i++) { cyl(0.13, 0.16, 8, 'wood', 13, 4, -8 - i * 18, {parent: G2}); box(2.2, 0.16, 0.16, 'wood', 13, 7.4, -8 - i * 18, {parent: G2}); }
  hills(P2, -330, 24, 'hillFar', 8);
  const w2 = well(P2, -4.6, 1.0, -15.5, 'cold', 1, 0.36), gh2 = ghost(P2, 24, 0, 1.2, 0.15), ru2 = ruler(P2, 5.8, 0, 9, 1, 0.2);

  // ═════ №3 Лонг-Бич: нефть
  const P3 = PL[3], G3 = new THREE.Group(); P3.add(G3);
  const S3 = sect(P3, {tops: [0, -1, -6, -11, -17, -34, -44], roles: ['soil', 'silt', 'clayS', 'rock', 'oilS', 'rock', 'deep'], ct: -17.2, cb: -33.6, X0: -90, X1: 90, n: 260, dx: 38, drop: 'oilD', s0: 1.3});
  const blu = (() => { const r = rnd(5), L = []; for (let i = 0; i < 260; i++) L.push([(r() - 0.5) * 76, -32.4 + 14.2 * ((i * 0.618) % 1), 0.18, 0.95 + r() * 0.8, r()]); const im = inst(P3, dropG, 'cold', L, {cast: false, mat: {smooth: true, emissive: 1, ei: 0.2}}); return (d, k) => { L.forEach((e, i) => { const s = Math.max(0.001, e[3] * sm((k * 1.6 - cl(Math.abs(e[0] - 8) / 34) * 0.9 - e[4] * 0.2) / 0.4)); put(im, i, [e[0], S3.g(e[1], d), 0.2, [s, s * 1.15, s * 0.35], 0]); }); im.instanceMatrix.needsUpdate = true; im.visible = k > 0.01; }; })();
  plane(G3, 'silt', -330, 330, -60, 0, 0); box(300, 0.25, 7, 'asphalt', 0, 0.08, -20, {parent: G3, cast: false, r: 0.02});
  plane(P3, 'sea', -400, 400, -440, -61, -1.2); box(400, 17, 1.6, 'conc', 0, -7, -60.4, {parent: P3, r: 0.05});
  const der = (x, z, H) => { const g = new THREE.Group(); g.position.set(x, 0, z); G3.add(g); const b = H * 0.15, a = H * 0.035, rod = (p, q, r) => { const A = new THREE.Vector3(...p), B = new THREE.Vector3(...q), m = cyl(r, r, A.distanceTo(B), 'woodDark', 0, 0, 0, {parent: g, seg: 5}); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, B.sub(A).normalize()); };
    const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; C.forEach(([i, j], n) => { rod([i * b, 0, j * b], [i * a, H, j * a], 0.24); const [i2, j2] = C[(n + 1) % 4]; for (let k = 0; k < 5; k++) { const u = k / 5, v = (k + 1) / 5, bu = lerp(b, a, u), bv = lerp(b, a, v); rod([i * bu, H * u, j * bu], [i2 * bv, H * v, j2 * bv], 0.13); rod([i * bv, H * v, j * bv], [i2 * bv, H * v, j2 * bv], 0.13); } }); box(a * 3, 0.8, a * 3, 'red', 0, H + 0.4, 0, {parent: g}); box(b * 2.2, 0.5, b * 2.2, 'wood', 0, 0.3, 0, {parent: g}); };
  [[-17, -34, 24], [-5, -46, 22], [9, -36, 25], [21, -48, 23], [-30, -48, 22], [34, -34, 24]].forEach((e) => der(...e));
  const pj = []; for (const [x, z, f] of [[-11, -9, 0], [10, -10, 2.2]]) { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(1.35); G3.add(g); box(8, 0.4, 2.2, 'conc', 0, 0.2, 0, {parent: g}); for (const s of [-1, 1]) for (const e of [-1, 1]) { const m = box(0.24, 4.3, 0.24, 'red', s * 0.75, 2.4, e * 0.6, {parent: g}); m.rotation.z = s * 0.33; } const b = new THREE.Group(); b.position.set(0, 4.6, 0); g.add(b); box(7, 0.55, 0.5, 'red', 0, 0, 0, {parent: b}); const hd = add(new THREE.CylinderGeometry(1.5, 1.5, 0.5, 12, 1, false, 0.3, 1.5), 'yell', -2.7, -0.2, 0, {parent: b, rot: [Math.PI / 2, -1.9, 0]}); box(1.3, 1.1, 1, 'dark', 3.2, -0.3, 0, {parent: b}); cyl(0.05, 0.05, 4.4, 'dark', -4.0, 2, 0, {parent: g}); box(1.8, 1.5, 1.4, 'pipe', 2.7, 1.1, 0, {parent: g}); pj.push({b, f}); }
  for (const [x, z, s] of [[-26, -24, 1], [26, -20, 1], [-36, -12, 0.9]]) { cyl(4 * s, 4 * s, 5 * s, 'white', x, 2.5 * s, z, {parent: G3, seg: 22}); cyl(4.15 * s, 4.15 * s, 0.4, 'casing', x, 5 * s, z, {parent: G3, seg: 22}); }
  { const A = []; for (let i = 0; i < 12; i++) A.push([-44 + i * 8, 0, -55, 1.5 + 0.4 * hash3(i, 1, 1)]); trees(G3, A, 'leaf'); }
  const shipOf = (parent, len) => { const g = new THREE.Group(); parent.add(g); const s = new THREE.Shape(); s.moveTo(-len / 2, -len * 0.08); s.lineTo(len * 0.36, -len * 0.08); s.lineTo(len / 2, 0); s.lineTo(len * 0.36, len * 0.08); s.lineTo(-len / 2, len * 0.08); s.closePath(); const hg = new THREE.ExtrudeGeometry(s, {depth: len * 0.1, bevelEnabled: false}); hg.rotateX(-Math.PI / 2); add(hg, 'hull', 0, -len * 0.01, 0, {parent: g}); box(len * 0.12, len * 0.15, len * 0.12, 'white', -len * 0.38, len * 0.16, 0, {parent: g}); for (let i = 0; i < 6; i++) box(len * 0.095, len * (0.05 + 0.03 * (i % 3)), len * 0.13, ['pipe', 'warm', 'grass'][i % 3], -len * 0.24 + i * len * 0.1, len * 0.125, 0, {parent: g}); return g; };
  const sh3 = shipOf(P3, 46); hills(P3, -400, 16, 'hillFar', 5);
  const w3 = well(P3, -7, 1.2, -27, 'oilD', 1, 0.6), w3b = well(P3, 8, 1.2, -27, 'cold', -1, 0.6), gh3 = ghost(P3, 44, 0), ru3 = ruler(P3, 1, 0, 9, 1.5);

  // ═════ №4 Джакарта: слева море (уровень 0), справа улицы (верх 1.2 − d)
  const P4 = PL[4], G4 = new THREE.Group(); P4.add(G4);
  const S4 = sect(P4, {tops: [1.2, 0.6, -1.6, -5, -8.5, -12, -20], roles: ['asphalt', 'soil', 'clayS', 'clayD', 'clayS', 'silt', 'rock'], ct: -1.8, cb: -11.8, X0: -1.9, X1: 80, n: 70, dx: 16, s0: 0.75, w: 0.2});
  const S4s = sect(P4, {tops: [-4.6, -6, -8.5, -12, -20], roles: ['bedS', 'clayS', 'clayD', 'silt', 'rock'], ct: -7, cb: -11.8, X0: -90, X1: -1.9, n: 10, dx: 12, s0: 0.5, w: 0.2}); S4s.upd(0, 0);
  plane(P4, 'sea', -400, -2.2, -440, -0.02, 0); plane(P4, 'bedS', -90, -2, -90, 0, -4.6);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(88, 4.6), new THREE.MeshStandardMaterial({color: '#4f9fc8', transparent: true, opacity: 0.72, depthWrite: false, roughness: 0.5})); m.position.set(-46, -2.3, 0.05); m.renderOrder = 5; P4.add(m); }
  { const wv = [], r = rnd(9); for (let i = 0; i < 120; i++) wv.push([-4 - r() * 90, 0.02, -2 - r() * 120, [1 + r() * 1.6, 0.1, 0.16], 0]); P4.userData.wv = inst(P4, boxG, 'ice', wv, {cast: false}); }
  const W4 = new THREE.Group(); P4.add(W4); box(0.7, 9, 160, 'conc', -2.2, -4.5, -79.9, {parent: W4, r: 0.03}); box(1.0, 0.35, 160, 'stone', -2.2, 0.1, -79.95, {parent: W4, r: 0.03}); for (let i = 0; i < 26; i++) box(0.4, 7, 0.5, 'stone', -1.75, -3.6, -2 - i * 5, {parent: W4, r: 0.03});
  plane(G4, 'pave', -1.85, 330, -440, 0, 1.2); box(3.4, 0.2, 150, 'asphalt', 0.6, 1.24, -75.5, {parent: G4, cast: false, r: 0.02}); box(70, 0.2, 3, 'asphalt', 37, 1.24, -13, {parent: G4, cast: false, r: 0.02});
  { const r = rnd(12), H = [], Tr = []; for (let j = 0; j < 12; j++) for (let i = 0; i < 9; i++) { const z = -4.4 - j * 6 - (j > 0 ? 3.4 : 0) - (j > 1 ? 0 : 0); H.push([5.6 + i * 6.2 + r() * 0.5, 1.2, z, [4.8, 4 + r() * 1.6, 4.4], 0]); if (r() < 0.35) Tr.push([2.9 + i * 6.2, 1.2, z + 1, 0.8 + r() * 0.3]); }
    inst(G4, wallG, 'white', H, {colors: ['#fff4e2', '#a9d3cf', '#f6d27a', '#f2b8a0', '#cfe0b8']}); inst(G4, roofG, 'tile', H); const near = H.filter((e) => e[2] > -30); inst(G4, boxG, 'door', near.map((e) => [e[0] - 1, 1.2, e[2] + e[3][2] * 0.4 + 0.03, [0.9, 1.9, 0.12], 0])); inst(G4, boxG, 'glassDark', near.map((e) => [e[0] + 0.9, 2.1, e[2] + e[3][2] * 0.4 + 0.03, [1.2, 1, 0.12], 0])); trees(G4, Tr, 'leaf');
    const B = []; for (let i = 0; i < 40; i++) B.push([10 + r() * 150, 1.2, -110 - r() * 120, [8 + r() * 5, 14 + r() * r() * 60, 8 + r() * 5], 0]); inst(G4, boxG, 'white', B, {material: towerM, colors: ['#f7e3c8', '#d8e0ea', '#a9d3cf', '#fff4e2']}); }
  { const g = new THREE.Group(); g.position.set(-13, -3.2, -26); P4.add(g); box(10, 7, 9, 'wall', 0, 3.5, 0, {parent: g}); box(10.6, 0.5, 9.6, 'pipe', 0, 7.1, 0, {parent: g}); add(new THREE.SphereGeometry(3, 16, 9, 0, 6.3, 0, 1.6), 'grass', 0, 7.3, 0, {parent: g}); cyl(0.12, 0.12, 2, 'gold', 0, 11, 0, {parent: g}); for (let i = 0; i < 3; i++) { box(1.5, 3.2, 0.2, 'glassDark', -3 + i * 3, 4.2, 4.55, {parent: g}); } cyl(0.8, 1, 13, 'wall', 6.6, 6.5, 2, {parent: g, seg: 10}); add(new THREE.ConeGeometry(1.2, 2.2, 10), 'grass', 6.6, 14, 2, {parent: g}); }
  const bt = []; for (const [x, z, s, c] of [[-7, -7, 1, 'hull'], [-9.5, -46, 1.3, 'pipe'], [-24, -14, 1.2, 'warm']]) { const g = new THREE.Group(); g.scale.setScalar(s); P4.add(g); const h = new THREE.Shape(); h.moveTo(-2.4, 0.9); h.lineTo(-1.8, -0.3); h.lineTo(1.7, -0.3); h.lineTo(2.9, 1.3); h.closePath(); const e = new THREE.ExtrudeGeometry(h, {depth: 1.5, bevelEnabled: false}); add(e, c, 0, 0, -0.75, {parent: g}); box(1.5, 1.2, 1.1, 'white', -0.7, 1.4, 0, {parent: g}); box(1.8, 0.16, 1.4, 'pipe', -0.7, 2.1, 0, {parent: g}); cyl(0.06, 0.06, 2.6, 'wood', 1, 2, 0, {parent: g}); bt.push({g, x, z}); }
  const w4 = well(P4, 9.6, 1.9, -10, 'cold', 1, 0.34), gh4 = (() => { const g = new THREE.Group(); P4.add(g); for (let i = 0; i < 20; i++) box(0.75, 0.15, 0.15, 'yell', -0.9 + i * 1.25, 1.2, 0.5, {parent: g, cast: false, mat: {emissive: 1, ei: 0.5}}); return g; })(), ru4 = ruler(P4, 5.4, 1.2, 4, 1, 0.17);

  // ═════ №5 Венеция: 1 ед. = 2 м
  const P5 = PL[5];
  plane(P5, 'lagoon', -400, 400, -440, 260, 0); { const wv = [], r = rnd(3); for (let i = 0; i < 200; i++) wv.push([(r() - 0.5) * 120, 0.02, -8 + r() * 44, [1.2 + r() * 2.4, 0.1, 0.2], 0]); P5.userData.wv = inst(P5, boxG, 'ice', wv, {cast: false}); }
  box(200, 2, 160, 'pave', 0, -0.25, -92, {parent: P5, r: 0.05}); box(200, 0.3, 1, 'white', 0, 0.72, -11.9, {parent: P5, r: 0.02}); { const L = []; for (let i = 0; i < 12; i++) for (let j = 0; j < 9; j++) L.push([-16.5 + i * 3, 0.72, -16 - j * 4, [0.22, 0.09, 4], 0]); inst(P5, boxG, 'white', L, {cast: false}); }
  const fl5 = new THREE.Mesh(new THREE.PlaneGeometry(200, 160).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({color: '#4fb0bd', transparent: true, opacity: 0.78, depthWrite: false, roughness: 0.4})); fl5.position.set(0, 0, -91.4); fl5.renderOrder = 5; P5.add(fl5);
  { // Дворец дожей (справа): аркада, лоджия, розовая стена с окнами, зубцы
    const g = new THREE.Group(); g.position.set(15.5, 0.75, -33); P5.add(g); box(18, 7.2, 34, 'pink', 0, 11.6, 0, {parent: g}); box(17, 8, 33, 'glassDark', 0, 4, 0, {parent: g}); box(18.2, 0.5, 34.2, 'white', 0, 3.9, 0, {parent: g}); box(18.2, 0.7, 34.2, 'white', 0, 7.8, 0, {parent: g});
    const col = [], arc = [], ob = [], bat = []; for (let i = 0; i <= 14; i++) col.push([-8.9, 0, -16.8 + i * 2.4, [0.6, 7.6, 0.6], 0]); for (let i = 0; i <= 28; i++) col.push([-8.95, 4, -16.8 + i * 1.2, [0.28, 3.6, 0.28], 0]); for (let i = 0; i <= 7; i++) col.push([-8.7 + i * 2.48, 0, 16.9, [0.6, 7.6, 0.6], 0]); for (let i = 0; i <= 14; i++) col.push([-8.7 + i * 1.24, 4, 16.95, [0.28, 3.6, 0.28], 0]); inst(g, boxG, 'white', col);
    for (let i = 0; i < 6; i++) ob.push([-9.05, 9.6, -14 + i * 5.4, [0.2, 3.2, 1.7], 0]); for (let i = 0; i < 4; i++) ob.push([-6.4 + i * 4.3, 9.6, 17.05, [1.7, 3.2, 0.2], 0]); inst(g, boxG, 'glassDark', ob); for (let i = 0; i < 28; i++) bat.push([-8.9, 15.2, -16.6 + i * 1.23, [0.3, 1.1, 0.6], 0]); for (let i = 0; i < 15; i++) bat.push([-8.7 + i * 1.24, 15.2, 16.9, [0.6, 1.1, 0.3], 0]); inst(g, boxG, 'white', bat); }
  { const g = new THREE.Group(); g.position.set(-10, 0.75, -48); P5.add(g); box(6.4, 26, 6.4, 'camp', 0, 13, 0, {parent: g}); for (let i = -1; i <= 1; i++) { box(0.5, 24, 0.3, 'campD', i * 2, 13, 3.25, {parent: g}); box(0.3, 24, 0.5, 'campD', 3.25, 13, i * 2, {parent: g}); } box(7.2, 0.7, 7.2, 'white', 0, 26.4, 0, {parent: g}); box(6, 4.2, 6, 'white', 0, 28.8, 0, {parent: g}); for (let i = -1; i <= 1; i++) { box(1, 2.8, 0.3, 'glassDark', i * 1.7, 28.8, 3.0, {parent: g}); box(0.3, 2.8, 1, 'glassDark', 3.0, 28.8, i * 1.7, {parent: g}); } box(6.6, 0.5, 6.6, 'white', 0, 31.2, 0, {parent: g}); box(5.6, 3.4, 5.6, 'camp', 0, 33.1, 0, {parent: g}); add(new THREE.ConeGeometry(4, 9.5, 4, 1), 'leafDark', 0, 39.5, 0, {parent: g, rot: [0, Math.PI / 4, 0]}); cyl(0.25, 0.3, 2.2, 'gold', 0, 45, 0, {parent: g}); }
  { const g = new THREE.Group(); g.position.set(3, 0.75, -66); P5.add(g); box(26, 11, 12, 'wall', 0, 5.5, 0, {parent: g}); for (let i = -2; i <= 2; i++) { const h = i ? 7 : 9; box(i ? 3.6 : 4.6, h, 0.6, 'glassDark', i * 5, h / 2, 6.1, {parent: g}); add(new THREE.CylinderGeometry(i ? 2.5 : 3, i ? 2.5 : 3, 0.8, 18, 1, false, -Math.PI / 2, Math.PI), 'gold', i * 5, i ? 10.6 : 11.2, 6.2, {parent: g, rot: [Math.PI / 2, 0, 0]}); } for (const [x, z, r] of [[0, -1, 4], [-8, -2, 3], [8, -2, 3]]) { cyl(r, r, 2.4, 'white', x, 12, z, {parent: g, seg: 18}); add(new THREE.SphereGeometry(r * 1.08, 18, 10, 0, 6.3, 0, 1.7), 'casing', x, 13.4, z, {parent: g}); cyl(0.2, 0.3, 2.4, 'gold', x, 13.4 + r * 1.3, z, {parent: g}); } }
  { const g = new THREE.Group(); g.position.set(-23, 0.75, -32); P5.add(g); box(13, 10, 34, 'white', 0, 5, 0, {parent: g}); const w = []; for (let i = 0; i < 13; i++) { w.push([6.5, 0.4, -15 + i * 2.5, [0.25, 3.6, 1.4], 0]); w.push([6.5, 5.6, -15 + i * 2.5, [0.25, 3, 1.3], 0]); } for (let i = 0; i < 5; i++) { w.push([-4.8 + i * 2.4, 0.4, 17, [1.4, 3.6, 0.25], 0]); w.push([-4.8 + i * 2.4, 5.6, 17, [1.3, 3, 0.25], 0]); } inst(g, boxG, 'glassDark', w); box(13.6, 0.7, 34.6, 'stone', 0, 10.2, 0, {parent: g}); }
  for (const x of [-4.6, 3]) { cyl(1.3, 1.5, 0.7, 'stone', x, 1.05, -16.5, {parent: P5, seg: 12}); cyl(0.62, 0.72, 12, x < 0 ? 'stone' : 'pink', x, 7.2, -16.5, {parent: P5, seg: 14}); cyl(1.1, 0.7, 1, 'white', x, 13.6, -16.5, {parent: P5, seg: 12}); add(blob(0.95, 4 + x, 0.25, 1.5, 1.5, 0.9, 0.7, 1), 'casing', x, 14.8, -16.5, {parent: P5}); }
  { const r = rnd(20), H = []; for (let i = 0; i < 60; i++) H.push([(r() < 0.5 ? -1 : 1) * (34 + r() * 60), 0.7, -20 - r() * 100, [8 + r() * 4, 7 + r() * 5, 8 + r() * 4], 0]); inst(P5, wallG, 'white', H, {colors: ['#f2b8a0', '#f6d27a', '#eac39a', '#e59a80']}); inst(P5, roofG, 'tile', H); }
  const gon = []; for (let i = 0; i < 5; i++) { const g = new THREE.Group(); P5.add(g); const s = new THREE.Shape(); s.moveTo(-3.2, 1.3); s.quadraticCurveTo(-2.4, 0, 0, -0.1); s.quadraticCurveTo(2.4, 0, 3.4, 1.8); s.quadraticCurveTo(2.2, 0.55, 0, 0.5); s.quadraticCurveTo(-2.2, 0.55, -3.2, 1.3); s.closePath(); add(new THREE.ExtrudeGeometry(s, {depth: 0.8, bevelEnabled: false}), 'dark', 0, 0, -0.4, {parent: g}); box(1.5, 0.35, 0.6, 'red', -0.3, 0.6, 0, {parent: g}); g.rotation.y = Math.PI / 2 + 0.06 * (i - 2); gon.push({g, x: -9 + i * 3.6, z: -7}); for (const e of [-1, 1]) cyl(0.12, 0.12, 4.6, i % 2 ? 'pipe' : 'red', -9 + i * 3.6 + 1.7, 1, -7 + e * 2.6, {parent: P5, seg: 6}); }

  const clouds = [cloud(sky, -90, 84, -190, 7, 51), cloud(sky, -10, 100, -210, 8, 52), cloud(sky, 80, 80, -180, 6.5, 53)];
  const animate = (q) => {
    const t = q.t ?? 0, pn = Math.round(q.pl ?? 1), d = q.d ?? 0, dry = q.dry ?? 0, pu = q.pump ?? 0, gv = (q.gh ?? 1) > 0.5 && d > 0.3;
    for (const k of [1, 2, 3, 4, 5]) PL[k].visible = k === pn;
    if (sun) { const v = sun.position.clone().sub(sun.target.position).normalize(); sun.position.copy(sun.target.position).addScaledVector(v, 300); }
    clouds.forEach((g) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * 0.4; });
    if (pn === 1) {
      G1.position.y = -d; AN.position.y = -d + 3.64 * (q.rel ?? d / 12); S1.upd(d, dry); w1(t, pu); gh1.visible = gv; ru1((q.gh ?? 1) > 0.5 ? d : 0);
      for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, u = (((i / 26 * 210 + t * 9 * (0.9 + 0.0 * i)) % 210) + 210) % 210, z = s > 0 ? -42 - u : -252 + u, x = s * (2.6 + 3.2 * (i % 4 > 1 ? 1 : 0)); put(carB, i, [x, 0.85, z, 1, 0]); put(carT, i, [x, 1.55, z, 1, 0]); } carB.instanceMatrix.needsUpdate = carT.instanceMatrix.needsUpdate = true;
    } else if (pn === 2) {
      G2.position.y = -d; S2.upd(d, dry); w2(t, pu); gh2.visible = gv; ru2((q.gh ?? 1) > 0.5 ? d : 0); P2.userData.sg.forEach(([m, y]) => { m.visible = y > -d - 0.4; });
    } else if (pn === 3) {
      G3.position.y = -d; const ij = q.inj ?? 0; S3.upd(d, dry); blu(d, ij); w3(t, pu); w3b(t, ij > 0.01 ? 1 : 0, true); gh3.visible = gv; ru3((q.gh ?? 1) > 0.5 ? d : 0);
      pj.forEach((e) => { e.b.rotation.z = 0.3 * Math.sin(t * 2.2 + e.f); }); sh3.position.set(-60 + t * 1.5, -1.2, -84);
    } else if (pn === 4) {
      G4.position.y = -d; S4.upd(d, dry); w4(t, pu); gh4.visible = gv; ru4((q.gh ?? 1) > 0.5 ? d : 0); W4.position.y = lerp(1.3, 3, q.wall ?? 1);
      bt.forEach(({g, x, z}, i) => { g.position.set(x + 0.6 * Math.sin(t * 0.4 + i), 0.12 * Math.sin(t * 1.4 + i), z); g.rotation.z = 0.04 * Math.sin(t * 1.2 + i); }); P4.userData.wv.position.x = 0.8 * Math.sin(t * 0.7);
    } else {
      const f = q.fl ?? 0; fl5.position.y = lerp(0.2, 1.35, f); fl5.visible = f > 0.01; P5.userData.wv.position.x = 0.8 * Math.sin(t * 0.7);
      gon.forEach(({g, x, z}, i) => { g.position.set(x, 0.1 * Math.sin(t * 1.5 + i) + 0.45 * f, z); g.rotation.z = 0.05 * Math.sin(t * 1.3 + i * 2); });
    }
  };
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
