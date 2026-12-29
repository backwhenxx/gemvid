// @ts-nocheck
// Мир «Отель подняли вместе с гостями» (29.12, «Сплав 2»): Чикаго, 1856–1861. 1 ед. = 1 м.
// Места (q.set): 0 — город у озера в разрезе (отель x −9…9, поперечная улица x 10,5…22, ряд деревянных домов x 24…74, озеро x > 80), 1 — квартал 100 м на домкратах,
//  2 — номер отеля с чаем у окна, 3 — спальный вагон ночью. Плоскость разреза z = 1,5, перед ней ничего нет.
// q: up 0..1 отель поднялся (1,83 м), винты крутятся сами; dig 0..1 земля под отелем вынута; fill 0..1 насыпь пришла от озера; pipe −1..0 труба въезжает, 0 закопана, 1 лежит на улице;
//  back 0..1 озеро давит в трубу; flow 0..1 вода идёт по трубе в озеро; lev 0..1 пунктир уровня озера; mud 0..1 лужи; dark 0..1 окна домов гаснут; lit 0..1 окна отеля; open 0..1 разрез домкрата;
//  rq 0..1 квартал поднялся; rm 0..1 вид за окном ушёл вниз; tr — место поезда по x; sx — куда смотрит солнце с тенью
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeKit, rnd, sm, lerp, vnoise, cutFace} from '../kit';
import {makeHero, pbr} from '../hero';

export const LOOK = 2, NEAR = 1, FAR = 1400, FOG = [130, 760], SHADOW = 34, SUNAT = [0, 0, -4], SKYR = 1200, SKYFOLLOW = 1;
const ZF = 1.5, FL = -2.4, RISE = 1.83, LAKE = -0.35;
const PX = 24, PY0 = -2.3; // начало трубы, глубина закопанной
export const T = {pipe: [44, 1.0, 2.0], pipeLow: [44, -2.3, 2.0], lake: [92, -0.6, 1.6], street: [16, 1.7, 1.5], door: [34.7, 1.2, -5.9], screw: [0.0, -1.0, 1.0], bed: [0, 2.4, 1.4], levl: [70, -0.35, 1.7]};
export const CAMS = {
  h0: {pos: [40, 14, 52], look: [1, 8.4, -5], fov: 40}, h1: {pos: [33, 9, 50], look: [1, 8.0, -5], fov: 40},
  r0: {pos: [0.75, 1.95, 4.3], look: [0.05, 1.42, -1], fov: 40}, r1: {pos: [0.45, 1.8, 3.4], look: [0.05, 1.4, -1], fov: 40},
  s0: {pos: [36, 12, 42], look: [10, 4.6, -6], fov: 40}, s1: {pos: [32, 10.5, 36], look: [11, 4.0, -6], fov: 40}, s2: {pos: [28, 9.5, 31], look: [12, 3.6, -6], fov: 40},
  c0: {pos: [128, 26, 62], look: [72, 7, -14], fov: 42}, c1: {pos: [116, 17, 50], look: [70, 5.5, -12], fov: 42},
  m0: {pos: [50, 4.6, 15], look: [43, 1.6, -5], fov: 42}, m1: {pos: [47, 4.2, 13], look: [40, 1.8, -6], fov: 42},
  p0: {pos: [66, 4.6, 27], look: [66, 0.4, 0], fov: 42}, p1: {pos: [70, 4.2, 25], look: [70, 0.3, 0], fov: 42}, p2: {pos: [66, 5.4, 26], look: [66, 1.0, 0], fov: 42}, p3: {pos: [58, 7, 26], look: [55, 1.4, -2], fov: 42},
  d0: {pos: [47, 8.4, 18], look: [41, 1.4, -5], fov: 42}, d1: {pos: [41.5, 8.4, 13], look: [35.6, 1.7, -5.4], fov: 42},
  j0: {pos: [13, 5, 30], look: [0, 1.6, -2], fov: 40}, j1: {pos: [5.4, 0.2, 13], look: [0.2, -0.9, 0], fov: 40}, j2: {pos: [2.0, -0.55, 6.6], look: [0.05, -1.2, 0.9], fov: 40}, j3: {pos: [1.6, -0.5, 6.1], look: [0.05, -1.0, 0.9], fov: 40},
  n0: {pos: [22, 6, 40], look: [0.5, 5.4, -4], fov: 40}, n1: {pos: [27, 9, 46], look: [0.8, 7.0, -4], fov: 40},
  q0: {pos: [28, 1.6, 17], look: [2, 1.6, -3], fov: 44}, q1: {pos: [62, 9, 30], look: [28, 5.4, -4], fov: 44}, q2: {pos: [76, 15, 40], look: [26, 5.0, -5], fov: 44},
  t0: {pos: [12, 3.6, 18], look: [0, 3.0, 0], fov: 42}, t1: {pos: [8, 3.2, 13], look: [0, 2.9, 0], fov: 42}, t2: {pos: [4.6, 3.0, 9], look: [0, 2.4, 0], fov: 42},
  e0: {pos: [24, 5, 38], look: [1, 6.0, -4], fov: 40}, e1: {pos: [40, 14, 52], look: [1, 8.4, -5], fov: 40},
  u0: {pos: [9, 0.6, 15], look: [0, 0.4, 0], fov: 40}, u1: {pos: [13, 2.4, 24], look: [0.4, 3.4, -2], fov: 40},
  cover: {pos: [27, 5.5, 40], look: [1, 6.0, -4], fov: 40},
};
export const ORBITS = {hook: {c: [1, 7.2, -5], r: [60, 63], lift: 1, h: [2, 7], a: [-18, 38], fov: 40}};
const hs = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

export function build(scene, sky) {
  const K = makeKit(scene, {soilA: '#5d4433', soilB: '#a9714a', soilC: '#5f9bb0', soilD: '#7d6f66', bould: '#a59c92', bould2: '#8d93a0', fillC: '#cf9f5e', mudC: '#77604a', far2: '#9fb6c4'}), {cloud, add: kadd, blob} = K, H = makeHero(scene), {M} = H;
  const sun = scene.children.find((c) => c.isDirectionalLight && c.castShadow);
  const bake = (root) => { root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), by = new Map(), del = [];
    root.traverse((e) => { if (!e.isMesh || e.isInstancedMesh || e.material.transparent || e.userData.keep) return; const key = e.material.uuid + e.castShadow; if (!by.has(key)) by.set(key, {m: e.material, c: e.castShadow, L: []}); let g = e.geometry.index ? e.geometry.toNonIndexed() : e.geometry.clone(); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, e.matrixWorld)); by.get(key).L.push(g); del.push(e); });
    del.forEach((e) => e.parent.remove(e)); for (const {m, c, L} of by.values()) { const e = new THREE.Mesh(mergeGeometries(L), m); e.castShadow = c; e.receiveShadow = true; root.add(e); } return root; };
  const grab = (fn) => { const n0 = scene.children.length, g = new THREE.Group(); fn(); scene.children.slice(n0).forEach((c) => g.add(c)); scene.add(g); return g; };

  // ── материалы: кирпич с мягким рисунком, стёкла, которые можно зажечь
  const brickTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#d8cfc6'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) { const v = 214 + Math.round(38 * hs(x < 0 ? 7 : x + y * 9, 3)); g.fillStyle = `rgb(${v},${v - 4},${v - 8})`; g.fillRect(x * 32 + (y % 2) * 16 + 1.5, y * 16 + 1.5, 29, 13); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const brick = (col) => new THREE.MeshStandardMaterial({color: col, map: brickTex, roughness: 0.86});
  const uvBox = (w, h, d, s = 2) => { const g = new THREE.BoxGeometry(w, h, d), u = g.attributes.uv, D = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < 24; i++) { const [a, b] = D[i >> 2]; u.setXY(i, u.getX(i) * a / s, u.getY(i) * b / s); } return g; };
  const pane = () => pbr('#33475a', 0.55, 0.14, {emissive: '#ffb04a', emissiveIntensity: 0});
  const stone = pbr('#e6dcc8', 0, 0.8), sill = pbr('#cfc3ac', 0, 0.85), trim = pbr('#3c5a4c', 0.1, 0.5), gold = M.brass, plank = M.wood, dplank = M.woodDark;
  const label = (s, w, h, bg, fg, font = 'bold 92px Georgia, serif') => { const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 512, c.height / 2 + 4, 960); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({map: t, roughness: 0.7}); };
  // окно: рама, стекло, наличник, подоконник. ax 'z' — смотрит на +z, 'x' — на +x
  const win = (p, x, y, z, w, h, gm, ax = 'z', o = {}) => { const g = H.grp(p, x, y, z); if (ax === 'x') g.rotation.y = Math.PI / 2; if (ax === '-x') g.rotation.y = -Math.PI / 2;
    H.add(new THREE.BoxGeometry(w + 0.34, h + 0.3, 0.12), o.fr ?? stone, g, 0, 0.02, 0.05); H.add(new THREE.BoxGeometry(w, h, 0.1), gm, g, 0, 0, 0.1, {cast: false}); H.add(new THREE.BoxGeometry(0.09, h, 0.1), 'white', g, 0, 0, 0.14, {cast: false}); H.add(new THREE.BoxGeometry(w, 0.09, 0.1), 'white', g, 0, h * 0.08, 0.14, {cast: false});
    H.add(new THREE.BoxGeometry(w + 0.6, 0.2, 0.42), sill, g, 0, -h / 2 - 0.16, 0.16); if (!o.plain) H.add(new THREE.BoxGeometry(w + 0.7, 0.3, 0.36), o.fr ?? stone, g, 0, h / 2 + 0.24, 0.14); };

  // ════ ОТЕЛЬ
  const HG = H.grp(), hot = [pane(), pane(), pane(), pane()], hbr = brick('#c8694e');
  { const b = H.grp(HG); H.add(uvBox(18, 18.4, 14), hbr, b, 0, 9.2, -7); H.bbox(18.7, 0.9, 14.7, stone, b, 0, 0.45, -7, {b: 0.08}); H.bbox(18.9, 0.5, 14.9, stone, b, 0, 4.55, -7, {b: 0.08});
    H.bbox(19.6, 0.55, 15.6, trim, b, 0, 18.3, -7, {b: 0.1}); H.bbox(20.2, 0.32, 16.2, trim, b, 0, 18.75, -7, {b: 0.08}); H.add(uvBox(18.2, 0.9, 14.2), hbr, b, 0, 19.2, -7);
    for (let i = 0; i < 22; i++) H.add(new THREE.BoxGeometry(0.28, 0.6, 0.5), trim, b, -9 + i * 0.857, 17.85, 0.3); for (let i = 0; i < 16; i++) H.add(new THREE.BoxGeometry(0.5, 0.6, 0.28), trim, b, 9.3, 17.85, -0.4 - i * 0.87);
    for (let f = 0; f < 4; f++) { const y = 6.55 + f * 3.15; for (let i = 0; i < 7; i++) win(b, -7.5 + i * 2.5, y, 0, 1.15, 1.95, hot[(i * 3 + f * 5) % 4]); for (let i = 0; i < 5; i++) win(b, 9, y, -1.9 - i * 2.55, 1.15, 1.95, hot[(i * 7 + f) % 4], 'x'); }
    // первый этаж: колонны, витрины, вход с крыльцом и навесом
    for (let i = 0; i < 7; i++) if (i !== 3) win(b, -7.5 + i * 2.5, 2.55, 0, 1.55, 2.5, hot[i % 4], 'z', {plain: 1}); for (let i = 0; i < 5; i++) win(b, 9, 2.55, -1.9 - i * 2.55, 1.55, 2.5, hot[i % 4], 'x', {plain: 1});
    H.add(new THREE.BoxGeometry(2.1, 3.1, 0.2), trim, b, 0, 2.45, 0.1); H.add(new THREE.BoxGeometry(0.75, 2.3, 0.12), hot[0], b, -0.45, 2.2, 0.2, {cast: false}); H.add(new THREE.BoxGeometry(0.75, 2.3, 0.12), hot[0], b, 0.45, 2.2, 0.2, {cast: false}); for (const s of [-0.1, 0.1]) H.add(new THREE.SphereGeometry(0.07, 12, 8), gold, b, s, 2.0, 0.32);
    for (let i = 0; i < 3; i++) H.bbox(2.9 - i * 0.2, 0.3, 1.25 - i * 0.36, stone, b, 0, 0.15 + i * 0.3, 0.65 - i * 0.16, {b: 0.03});
    H.bbox(3.4, 0.22, 1.5, trim, b, 0, 4.15, 0.75); for (const s of [-1.5, 1.5]) H.rod(0.07, 3.6, gold, b, s, 2.2, 1.3);
    H.add(new THREE.BoxGeometry(11, 0.95, 0.12), label('TREMONT HOUSE', 11, 0.95, '#20342c', '#e8c36a'), b, 0, 5.05, 0.34); H.bbox(11.3, 1.2, 0.12, gold, b, 0, 5.05, 0.22, {b: 0.03});
    for (const [x, z] of [[-6, -4], [5.5, -9], [-2, -11]]) { H.add(uvBox(1.3, 2.2, 1.3), hbr, b, x, 20.4, z); H.bbox(1.6, 0.25, 1.6, stone, b, x, 21.5, z); }
    bake(b); }
  H.rod(0.09, 6, 'white', HG, 0, 22.3, -1.2); const flagG = new THREE.PlaneGeometry(3, 1.7, 14, 6), flag = H.add(flagG, new THREE.MeshStandardMaterial({color: '#c23b2c', side: 2, roughness: 0.8}), HG, 1.55, 24.2, -1.2);
  const smk = [[-6, 21.8, -4], [5.5, 21.8, -9]].map(([x, y, z]) => H.vapor(HG, x, y, z, {s: 2.2, op: 0.4, color: '#e9e4dc', dx: 2}));
  // балки под отелем
  { const b = H.grp(HG); for (let i = 0; i < 15; i++) H.add(new THREE.BoxGeometry(0.34, 0.33, 14.9), plank, b, -8.4 + i * 1.2, -0.18, -6.55); for (let i = 0; i < 9; i++) H.add(new THREE.BoxGeometry(18.6, 0.3, 0.36), dplank, b, 0, -0.5, 0.75 - i * 1.7); bake(b); }

  // ════ ДОМКРАТЫ: чугунный колокол, стальной винт, рычаг
  const lathe = (pts, seg = 20) => new THREE.LatheGeometry(pts.map((a) => new THREE.Vector2(...a)), seg);
  const baseP = [[0, 0], [0.4, 0], [0.42, 0.06], [0.38, 0.12], [0.25, 0.5], [0.24, 0.68], [0.29, 0.7], [0.29, 0.86], [0.16, 0.88]], zig = [[0, -2.7]]; for (let i = 0; i < 24; i++) { zig.push([0.115, -2.7 + i * 0.1], [0.15, -2.65 + i * 0.1]); } zig.push([0.115, -0.28], [0.2, -0.27], [0.2, -0.06], [0.27, -0.05], [0.27, 0], [0, 0]);
  const jackSet = (parent, list) => { const n = list.length, d = new THREE.Object3D(), mk = (g, m) => { const e = new THREE.InstancedMesh(g, typeof m === 'string' ? M[m] : m, n); e.castShadow = e.receiveShadow = true; e.frustumCulled = false; parent.add(e); return e; };
    const pad = mk(new THREE.BoxGeometry(0.95, 0.24, 0.95), 'wood'), bs = mk(lathe(baseP), 'iron'), sc = mk(lathe(zig, 14), 'steel'), lv = mk(new THREE.CylinderGeometry(0.035, 0.035, 1.0, 8).rotateZ(Math.PI / 2).translate(0.32, -0.165, 0), 'steel');
    list.forEach(([x, z], i) => { d.rotation.set(0, 0, 0); d.position.set(x, FL + 0.12, z); d.updateMatrix(); pad.setMatrixAt(i, d.matrix); d.position.y = FL + 0.24; d.updateMatrix(); bs.setMatrixAt(i, d.matrix); });
    return (y, ang) => { list.forEach(([x, z], i) => { d.position.set(x, y, z); d.rotation.set(0, ang + hs(i, 4) * 0.5, 0); d.updateMatrix(); sc.setMatrixAt(i, d.matrix); lv.setMatrixAt(i, d.matrix); }); sc.instanceMatrix.needsUpdate = lv.instanceMatrix.needsUpdate = true; }; };
  const JG = H.grp(); const jl = []; for (let r = 0; r < 8; r++) for (let i = 0; i < 15; i++) if (!(r === 0 && i === 7)) jl.push([-8.4 + i * 1.2, 0.85 - r * 1.85]); const jacks = jackSet(JG, jl);
  // главный домкрат — с настоящей резьбой и вырезанной долькой
  const HJ = H.grp(JG, 0, FL + 0.24, 0.85); H.bbox(1.0, 0.24, 1.0, 'wood', HJ, 0, -0.12, 0); const jb = H.qcut([[0.17, 0.02], [0.4, 0], [0.42, 0.06], [0.38, 0.12], [0.26, 0.5], [0.25, 0.68], [0.3, 0.7], [0.3, 0.86], [0.17, 0.88]], 'iron', 'cut', HJ, {a0: 0.1, a1: 1.75});
  const HS = H.grp(JG, 0, 0, 0.85); H.rod(0.115, 2.5, 'steel', HS, 0, -1.45, 0); { const c = new THREE.Curve(); c.getPoint = (t, o = new THREE.Vector3()) => o.set(Math.cos(t * 150.8) * 0.128, -2.7 + t * 2.42, Math.sin(t * 150.8) * 0.128); H.add(new THREE.TubeGeometry(c, 760, 0.026, 6), 'chrome', HS); } H.turned([[0.1, -0.28], [0.2, -0.27], [0.2, -0.06], [0.27, -0.05], [0.27, 0]], 'steel', HS); H.rod(0.04, 1.5, 'red', HS, 0.42, -0.165, 0, 'x');

  // ════ ЗЕМЛЯ В РАЗРЕЗЕ
  const bound = (k, x) => k === 0 ? 0 : [0, -0.95, -3.5, -6.2, -60][k] + (k < 4 ? 0.35 * (vnoise(x * 0.12, k * 3, 0) - 0.5) : 0);
  const face = (hx) => grab(() => cutFace(K, ['soilA', 'soilB', 'soilC', 'soilD'], bound, -160, 80, [{x0: -hx, x1: hx, y0: FL, y1: 0.01}], ZF, 0.8));
  const faceA = face(9.6), faceQ = face(51.2);
  const stones = (g, hx) => { const r = rnd(5); for (let i = 0; i < 190; i++) { const x = -90 + r() * 168, y = -0.7 - r() * 8, s = 0.1 + r() * r() * 0.4; if (Math.abs(x) < hx + 0.6 && y > FL - 0.6) continue; const e = H.add(blob(s, i, 0.25, 1.5, 1.3, 0.8, 0.35, 0), K.M(i % 3 ? 'stone' : 'rock'), g, x, y, ZF, {cast: false}); e.rotation.z = r() * 3; } for (let i = 0; i < 90; i++) { const x = -92 + i * 1.9 + r() * 1.4, y = -7.4 - r() * 8, s = 0.45 + r() * 1.0; const e = H.add(blob(s, 300 + i, 0.2, 1.3, 1.35, 0.8, 0.3, 1), K.M(i % 3 ? 'bould' : 'bould2'), g, x, y, ZF, {cast: false}); e.rotation.z = r() * 0.8 - 0.4; } const wv = pbr('#a9dcea', 0.1, 0.2); for (let i = 0; i < 120; i++) { const x = -92 + r() * 170, y = -4.2 - r() * 1.7, e = H.add(new THREE.SphereGeometry(0.09 + r() * 0.1, 12, 8), wv, g, x, y, ZF, {cast: false}); e.scale.z = 0.4; } bake(g); };
  { const a = H.grp(faceA); stones(a, 9.6); const b = H.grp(faceQ); stones(b, 51.2); }
  const pit = (hx, p) => { const c = K.M('soilB', {side: 2}), g = H.grp(p); H.add(new THREE.PlaneGeometry(hx * 2, 16), c, g, 0, FL, -6.4, {rot: [-Math.PI / 2, 0, 0], cast: false}); H.add(new THREE.PlaneGeometry(hx * 2, -FL), K.M('soilA', {side: 2}), g, 0, FL / 2, -14.3, {cast: false}); for (const s of [-1, 1]) H.add(new THREE.PlaneGeometry(16, -FL), c, g, s * hx, FL / 2, -6.4, {rot: [0, Math.PI / 2, 0], cast: false}); };
  pit(9.6, faceA); pit(51.2, faceQ);
  // пробка: земля под отелем, которую вынимают (уходит вниз за разрез)
  const plug = H.grp(); { const z = 1.44; H.add(new THREE.BoxGeometry(19.1, 0.95, 15.6), K.M('soilA'), plug, 0, -0.5, z - 7.8); H.add(new THREE.BoxGeometry(19.1, 1.5, 15.6), K.M('soilB'), plug, 0, -1.72, z - 7.8); const r = rnd(9); for (let i = 0; i < 26; i++) H.add(blob(0.12 + r() * 0.2, i, 0.25, 1.5, 1.3, 0.8, 0.3, 0), K.M('stone'), plug, -9 + r() * 18, -0.4 - r() * 1.8, z, {cast: false}); bake(plug); }
  // поверхность: плита города (с ямами под отель и квартал)
  const slab = (hx) => { const s = new THREE.Shape(); s.moveTo(-700, -ZF); s.lineTo(80, -ZF); s.lineTo(80, 95); s.lineTo(-700, 95); s.closePath(); const h = new THREE.Path(); h.moveTo(-hx, -ZF + 0.001); h.lineTo(-hx, 14.3); h.lineTo(hx, 14.3); h.lineTo(hx, -ZF + 0.001); h.closePath(); s.holes.push(h); const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); return H.add(g, K.M('mudC'), scene, 0, 0, 0, {cast: false}); };
  const slabA = slab(9.6), slabQ = slab(51.2);
  // озеро: вода до горизонта и срез воды справа
  const lakeW = H.water(3200, 1500, scene, 0, LAKE, ZF - 750, {f: 0.5, a: 0.05, color: '#2f7f9c'});
  { const l = new THREE.Shape([[80, -750], [1600, -750], [1600, 750], [-1600, 750], [-1600, -653.5], [80, -653.5]].map((v) => new THREE.Vector2(...v))); lakeW.geometry = new THREE.ShapeGeometry(l); } // вода только там, где озеро: иначе она видна в яме под отелем
  H.add(new THREE.PlaneGeometry(400, 60), new THREE.MeshStandardMaterial({color: '#3f8fae', roughness: 0.6}), scene, 280, LAKE - 30.02, ZF - 0.02, {cast: false}); H.add(new THREE.PlaneGeometry(400, 40), K.M('soilB'), scene, 280, -33, ZF + 0.3, {cast: false});
  { const g = H.grp(); for (let i = 0; i < 26; i++) { H.rod(0.22, 5, dplank, g, 79.7, -1.3, ZF - 0.3 - i * 1.6); } H.add(new THREE.BoxGeometry(0.5, 0.4, 44), plank, g, 79.8, 0.35, -20); bake(g); }
  // парусники
  const ships = [[130, -60, 1.5], [190, -170, 2], [-40, -260, 2.2], [60, -210, 1.8]].map(([x, z, s]) => { const g = H.grp(scene, x, LAKE, z); g.scale.setScalar(s); const hull = new THREE.Shape(); hull.moveTo(-6, 2); hull.lineTo(6.5, 2.2); hull.lineTo(5, 0); hull.lineTo(-5, 0); hull.closePath(); H.plate(hull, 2.2, 'woodDark', g, 0, -0.4, -1.1); for (const m of [-2.6, 1.8]) { H.rod(0.13, 11, 'wood', g, m, 7, 0); const sl = new THREE.Shape(); sl.moveTo(0, 0); sl.lineTo(3.6, 0.6); sl.lineTo(0.2, 7.6); sl.closePath(); H.plate(sl, 0.05, 'white', g, m + 0.2, 3, 0, {b: 0.02}); } return bake(g); });

  // ════ ГОРОД НА ЗАДНЕМ ПЛАНЕ
  const gable = (p, x, z, w, h, d, wall, rf, along = 'z', y0 = 0) => { H.add(new THREE.BoxGeometry(w, h, d), wall, p, x, y0 + h / 2, z); const L = along === 'z' ? w : d, D = along === 'z' ? d : w, s = new THREE.Shape(); s.moveTo(-L / 2 - 0.35, 0); s.lineTo(L / 2 + 0.35, 0); s.lineTo(0, L * 0.42); s.closePath(); const g = new THREE.ExtrudeGeometry(s, {depth: D + 0.5, bevelEnabled: false}); g.translate(0, 0, -(D + 0.5) / 2); if (along === 'x') g.rotateY(Math.PI / 2); H.add(g, rf, p, x, y0 + h - 0.03, z); };
  const wallsC = ['#e9dcc2', '#cfd8d3', '#d9b48e', '#c8785c', '#e6d2a4', '#b7c3b0'].map((c) => pbr(c, 0, 0.85)), roofs = ['#6d5a52', '#8a5044', '#58636b'].map((c) => pbr(c, 0, 0.85)), cityG = pane();
  const CITY = H.grp(); { const r = rnd(31);
    for (let row = 0; row < 7; row++) for (let i = 0; i < 40; i++) { const x = -250 + i * 8.6 + (r() - 0.5) * 1.2, z = -23 - row * 10.5; if (x > 8 && x < 25) continue; if (x > 74) continue; if (Math.abs((x + 400) % 62) < 6) continue; const w = 6.2 + r() * 1.4, h = 4.2 + r() * 4, d = 7; gable(CITY, x, z, w, h, d, wallsC[Math.floor(r() * 6)], roofs[Math.floor(r() * 3)], r() < 0.6 ? 'z' : 'x'); for (const a of [-1.5, 1.5]) for (let f = 0; f < (h > 6 ? 2 : 1); f++) H.add(new THREE.BoxGeometry(1, 1.5, 0.12), cityG, CITY, x + a, 1.9 + f * 3, z + 3.56, {cast: false}); if (i % 3 === 0) H.add(new THREE.BoxGeometry(0.8, 2.4, 0.8), roofs[1], CITY, x + 1.6, h + 2, z - 1); }
    for (const [x, z, s] of [[-26, -46, 1], [46, -58, 1.2], [-92, -66, 1.3]]) { H.add(new THREE.BoxGeometry(5 * s, 16 * s, 5 * s), wallsC[0], CITY, x, 8 * s, z); H.add(new THREE.ConeGeometry(4 * s, 14 * s, 4), roofs[2], CITY, x, 23 * s, z, {rot: [0, Math.PI / 4, 0]}); }
    // дома вдоль поперечной улицы за отелем и соседи слева
    for (let i = 0; i < 6; i++) { const z = -20 - i * 11; gable(CITY, 5.4, z - 1, 7, 6 + (i % 3), 8, wallsC[(i * 2 + 1) % 6], roofs[i % 3], 'x'); gable(CITY, 26.5, z - 1, 7, 6.5 + (i % 2) * 1.4, 8, wallsC[(i * 3) % 6], roofs[(i + 1) % 3], 'x'); }
    bake(CITY); }
  const LEFT = H.grp(); { const c = ['#e3cfa0', '#a9bcae', '#cf9a74', '#d8d0c0']; for (let i = 0; i < 8; i++) { const x = -15.5 - i * 8.4; gable(LEFT, x, -9, 7.2, 6.4 + (i % 3) * 0.9, 10, pbr(c[i % 4], 0, 0.8), roofs[i % 3], 'z'); H.add(new THREE.BoxGeometry(1.2, 2.3, 0.14), dplank, LEFT, x - 1.6, 1.25, -3.95); for (const [a, y] of [[1.2, 1.9], [-1.6, 4.9], [1.4, 4.9]]) win(LEFT, x + a, y, -4, 1.1, 1.5, cityG, 'z', {fr: M.white}); H.add(new THREE.BoxGeometry(7.4, 0.16, 2), plank, LEFT, x, 0.12, -2.9); } bake(LEFT); }
  const chim = [[-52, 11, -44], [40, 11, -34], [-118, 11, -54]].map(([x, y, z]) => H.vapor(scene, x, y, z, {s: 4, op: 0.35, color: '#ddd6cc', dx: 2}));

  // ════ РЯД ДЕРЕВЯННЫХ ДОМОВ (x 24…74): двери окажутся в яме
  const ROW = H.grp(), hw = Array.from({length: 6}, pane); { const col = ['#e8c67c', '#a8c3b4', '#d98f6a', '#e9e0cc', '#8fb0c4', '#d9b27e'];
    for (let i = 0; i < 6; i++) { const x = 28.2 + i * 8.4, z = -10.6, wm = pbr(col[i], 0, 0.75), h = 6.2 + (i % 2) * 0.7; gable(ROW, x, z, 7, h, 9, wm, roofs[i % 3], 'z'); for (let k = 0; k < 9; k++) H.add(new THREE.BoxGeometry(7.04, 0.05, 0.06), wm, ROW, x, 0.6 + k * 0.62, -6.07, {cast: false});
      H.add(new THREE.BoxGeometry(1.5, 2.6, 0.14), 'white', ROW, x - 1.9, 1.4, -6.03); H.add(new THREE.BoxGeometry(1.15, 2.3, 0.14), [M.red, M.green, M.blue][i % 3], ROW, x - 1.9, 1.3, -5.96); H.add(new THREE.SphereGeometry(0.07, 10, 8), gold, ROW, x - 1.5, 1.3, -5.85);
      win(ROW, x + 1.2, 1.9, -6.1, 1.9, 1.5, hw[i], 'z', {fr: M.white}); for (const a of [-1.8, 1.6]) win(ROW, x + a, 4.8, -6.1, 1.1, 1.5, hw[i], 'z', {fr: M.white}); H.add(new THREE.BoxGeometry(2, 0.22, 0.9), stone, ROW, x - 1.9, 0.11, -5.5); H.add(new THREE.BoxGeometry(0.8, 2, 0.8), hbr, ROW, x + 2, h + 2.4, -11); }
    bake(ROW); }
  // улица: доски, бочки, ящики, телега, столбы, лужи
  const STR = H.grp(); { const r = rnd(12); for (let i = 0; i < 34; i++) { const e = H.add(new THREE.BoxGeometry(2.6, 0.12, 0.42), i % 2 ? plank : dplank, STR, 25 + i * 1.5 + r(), 0.09, -3.4 + r() * 0.8); e.rotation.y = (r() - 0.5) * 0.7; } bake(STR); }
  const CART = H.grp(scene, 38.5, 0, -1.7); { const w = (x, z) => { const g = H.grp(CART, x, 0.42, z); H.ring(0.78, 0.09, 'woodDark', g, 0, 0, 0, 'z', {seg: 32}); H.ring(0.86, 0.035, 'iron', g, 0, 0, 0, 'z', {seg: 32}); for (let i = 0; i < 5; i++) { const e = H.add(new THREE.BoxGeometry(1.5, 0.08, 0.08), dplank, g); e.rotation.z = i * 0.628; } H.rod(0.14, 0.3, 'iron', g, 0, 0, 0, 'z'); }; for (const x of [-1.4, 1.4]) for (const z of [-0.95, 0.95]) w(x, z); H.bbox(4.2, 0.18, 1.6, plank, CART, 0, 0.98, 0); for (const z of [-0.75, 0.75]) H.bbox(4.2, 0.5, 0.1, plank, CART, 0, 1.3, z); H.rod(0.07, 2.6, dplank, CART, 3.2, 0.62, 0, 'x'); for (const [x, z] of [[-1.2, 0.1], [-0.2, -0.15], [0.9, 0.1]]) { H.turned([[0, 0], [0.36, 0], [0.46, 0.45], [0.36, 0.9], [0, 0.9]], 'wood', CART, x, 1.07, z); for (const y of [0.2, 0.7]) H.ring(0.43, 0.03, 'iron', CART, x, 1.07 + y, z); } CART.rotation.set(0.05, 0.1, -0.07); bake(CART); }
  const pud = pbr('#6f6a45', 0.1, 0.08), PUD = H.grp(); { const r = rnd(77); for (let i = 0; i < 26; i++) { const g = new THREE.CircleGeometry(1, 22), p = g.attributes.position; for (let k = 1; k < p.count; k++) { const a = Math.atan2(p.getY(k), p.getX(k)), q = 0.8 + 0.25 * Math.sin(a * 3 + i) + 0.12 * Math.sin(a * 5 + i * 2); p.setXY(k, p.getX(k) * q, p.getY(k) * q); } g.rotateX(-Math.PI / 2); const e = H.add(g, pud, PUD, i < 16 ? 26 + i * 3 + r() : 12.4 + r() * 7.6, 0.05 + (i % 4) * 0.035, i < 16 ? -0.6 - r() * 3.6 : -0.4 - (i - 16) * 2.2, {cast: false}); e.userData.s = [1.1 + r() * 1.3, 0.5 + r() * 0.6]; } }

  // ════ ТРУБА (кирпичный полужёлоб перед разрезом: видно, что внутри)
  const PG = H.grp(), PL = 57, pr = 0.62; { const h = new THREE.CylinderGeometry(pr, pr, PL, 28, 1, true, Math.PI / 2, Math.PI); h.rotateZ(Math.PI / 2); // полуцилиндр
    const mk = (r0, r1) => { const s = new THREE.Shape(); s.absarc(0, 0, r1, -Math.PI / 2, Math.PI / 2, false); s.absarc(0, 0, r0, Math.PI / 2, -Math.PI / 2, true); s.closePath(); return s; }; // дуга к −z
    const g = new THREE.ExtrudeGeometry(mk(pr, pr + 0.17), {depth: PL, bevelEnabled: false, curveSegments: 28}); g.rotateY(Math.PI / 2); H.add(g, pbr('#b65a40', 0, 0.8), PG, 0, 0, 0); // ось трубы — вдоль x
    for (const s of [-1, 1]) H.add(new THREE.BoxGeometry(PL, 0.17, 0.05), 'cut', PG, PL / 2, s * (pr + 0.085), 0.02, {cast: false}); for (let i = 0; i < 29; i++) { const e = H.add(new THREE.ExtrudeGeometry(mk(pr + 0.16, pr + 0.27), {depth: 0.2, bevelEnabled: false, curveSegments: 20}), pbr('#8f4330', 0, 0.8), PG, 0.2 + i * 1.95, 0, 0); e.rotation.y = Math.PI / 2; } bake(PG); }
  // вода в трубе: тёмная лента с бусинами
  const watM = pbr('#7c7440', 0.05, 0.12), wat = H.add(new THREE.BoxGeometry(1, 0.5, 0.5).translate(0.5, 0, 0), watM, PG, 0, -0.33, -0.3, {cast: false}), watB = H.add(new THREE.BoxGeometry(1, 1, 0.5).translate(-0.5, 0, 0), pbr('#3f8fae', 0.05, 0.12), PG, PL, -0.06, -0.31, {cast: false});
  const fl = H.flow([[0.5, -0.2, 0.05], [20, -0.2, 0.05], [40, -0.2, 0.05], [57.4, -0.2, 0.1], [58.3, -1.2, 0.3]], 60, 0.09, '#d8c257', PG, {stretch: 3, j: 0.05}), bk = H.flow([[62, 0.1, 0.1], [54, 0.05, 0.1], [40, 0.0, 0.1], [24, -0.1, 0.1]], 34, 0.09, '#8fdcff', PG, {stretch: 3, j: 0.08});
  const dash = H.grp(scene, 0, LAKE, 1.75); for (let i = 0; i < 26; i++) H.add(new THREE.BoxGeometry(1.1, 0.13, 0.05), new THREE.MeshBasicMaterial({color: '#7fd8ff'}), dash, 81 - i * 1.9, 0, 0, {cast: false, recv: false});
  const FALL = H.vapor(scene, 81.6, LAKE - 0.2, ZF, {s: 0.8, op: 0.5});

  // ════ НАСЫПЬ: фронт идёт от озера к отелю
  const fm = K.M('fillC'), fillTop = H.grp(); const NXF = 90, X0 = 10.6, X1 = 79.4, Z0 = -4.3;
  const strip = (nx, nz) => { const g = new THREE.PlaneGeometry(1, 1, nx, nz); g.rotateX(-Math.PI / 2); return g; };
  const fa = H.add(strip(NXF, 8), fm, fillTop, 0, 0, 0), fb = H.add(strip(10, 34), fm, fillTop, 0, 0, 0), ff = H.add(new THREE.PlaneGeometry(1, 1, NXF, 1), pbr('#b9854a', 0, 0.95, {bump: 'conc', bk: 1}), fillTop, 0, 0, 0, {cast: false}); [fa, fb, ff].forEach((e) => (e.frustumCulled = false));
  const hAt = (x, f) => RISE * sm((x - lerp(86, 2, f)) / 7);
  const setFill = (f) => { fillTop.visible = f > 0.01; if (!fillTop.visible) return; const n1 = NXF + 1; let p = fa.geometry.attributes.position; for (let j = 0; j <= 8; j++) for (let i = 0; i < n1; i++) { const x = lerp(X0, X1, i / NXF), e = i === 0 || i === NXF ? 0 : 1, zz = j === 0 ? Z0 : lerp(Z0 + 0.12, ZF, (j - 1) / 7), h = j === 0 ? 0 : hAt(x, f) * e; p.setXYZ(j * n1 + i, x, h * (1 + (e && j < 8 ? 0.05 * (hs(i + j * 91, 5) - 0.5) : 0)) - (h < 0.02 ? 0.25 : 0), zz); } p.needsUpdate = true; fa.geometry.computeVertexNormals();
    p = ff.geometry.attributes.position; for (let i = 0; i < n1; i++) { const x = lerp(X0, X1, i / NXF), h = hAt(x, f); p.setXYZ(i, x, Math.max(0.001, h) - (h < 0.02 ? 0.25 : 0), ZF + 0.01); p.setXYZ(n1 + i, x, -0.01 - (h < 0.02 ? 0.25 : 0), ZF + 0.01); } p.needsUpdate = true; ff.geometry.computeVertexNormals();
    p = fb.geometry.attributes.position; const h = hAt(16, f); for (let j = 0; j <= 34; j++) for (let i = 0; i <= 10; i++) { const e = i === 0 || i === 10 ? 0 : 1, x = i === 0 ? 10.6 : i === 10 ? 21.8 : lerp(10.72, 21.68, (i - 1) / 8); p.setXYZ(j * 11 + i, x, h * e * (1 + (e && j < 34 ? 0.05 * (hs(i + j * 17, 6) - 0.5) : 0)) - (h < 0.02 ? 0.3 : 0), lerp(-92, Z0 + 0.1, j / 34)); } p.needsUpdate = true; fb.geometry.computeVertexNormals(); };
  // комья, которые сыплются на фронт
  const cl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), K.M('fillC'), 130); cl.castShadow = true; cl.frustumCulled = false; scene.add(cl); const D = new THREE.Object3D();
  // мелочь на новой улице
  const LAMPS = H.grp(); const lampM = pbr('#ffe2a0', 0, 0.3, {emissive: '#ffb04a', emissiveIntensity: 0.4}); for (const [x, z] of [[11.6, -1], [20.8, -10], [11.6, -26], [20.8, -34]]) { const g = H.grp(LAMPS, x, 0, z); H.turned([[0.2, 0], [0.2, 0.3], [0.09, 0.45], [0.07, 3.2], [0.16, 3.3]], 'iron', g); H.turned([[0.14, 3.3], [0.26, 3.9], [0, 4.2]], lampM, g, 0, 0, 0, {seg: 6}); } bake(LAMPS);

  // ════ КВАРТАЛ 100 м
  const QG = H.grp(), QJ = H.grp(), qg = [pane(), pane(), pane()]; { const b = H.grp(QG), col = ['#b85f49', '#e0cba0', '#a8543f', '#c9b79a', '#8f5a4a'];
    for (let i = 0; i < 5; i++) { const x = -40 + i * 20, h = [15.2, 13.2, 16.4, 14, 15.6][i], m = brick(col[i]); H.add(uvBox(19.9, h, 13), m, b, x, h / 2, -7.2); H.bbox(20, 0.5, 13.6, stone, b, x, 0.25, -7.2); H.bbox(20, 0.5, 0.9, [trim, stone, M.woodDark, trim, stone][i], b, x, h + 0.1, -0.6); H.bbox(20, 0.35, 0.6, stone, b, x, 4.5, -0.6);
      const nf = Math.floor((h - 5) / 3.1); for (let f = 0; f < nf; f++) for (let k = 0; k < 6; k++) win(b, x - 8.2 + k * 3.28, 6.5 + f * 3.15, -0.7, 1.3, 1.9, qg[(k + f * 2 + i) % 3]);
      for (let k = 0; k < 3; k++) { const sx = x - 6.6 + k * 6.6; H.add(new THREE.BoxGeometry(5.4, 3.3, 0.16), [trim, dplank, M.blue][(i + k) % 3], b, sx, 2.3, -0.66); H.add(new THREE.BoxGeometry(3.1, 2.3, 0.14), qg[2], b, sx - 0.8, 2.2, -0.56, {cast: false}); H.add(new THREE.BoxGeometry(1.1, 2.6, 0.14), qg[2], b, sx + 1.7, 1.9, -0.56, {cast: false});
        for (let s = 0; s < 6; s++) { const e = H.add(new THREE.BoxGeometry(0.86, 0.08, 1.9), s % 2 ? M.white : [M.red, M.green, M.blue, M.yellow][(i * 3 + k) % 4], b, sx - 2.15 + s * 0.86, 3.75, 0.2); e.rotation.x = 0.35; }
        const t = (i * 3 + k) % 3; if (t === 0) for (const a of [0, 0.95]) H.turned([[0, 0], [0.34, 0], [0.44, 0.45], [0.34, 0.9], [0, 0.9]], 'wood', b, sx - 2 + a, 0.42, 0.65); if (t === 1) { H.bbox(1, 0.7, 0.8, plank, b, sx - 1.5, 0.76, 0.7); H.bbox(0.7, 0.5, 0.6, plank, b, sx - 1.4, 1.36, 0.7); } if (t === 2) for (let a = 0; a < 3; a++) H.add(blob(0.32, a, 0.15, 1.2, 1, 1.25, 0.9), K.M('sand'), b, sx - 2 + a * 0.6, 0.78, 0.7); } }
    H.bbox(100, 0.28, 2.6, plank, b, 0, 0.28, 0.1); // навесной тротуар едет вместе с домами
    for (let i = 0; i < 84; i++) H.add(new THREE.BoxGeometry(0.34, 0.33, 14.6), plank, b, -49.8 + i * 1.2, -0.18, -6.0); for (let i = 0; i < 6; i++) H.add(new THREE.BoxGeometry(100.4, 0.3, 0.36), dplank, b, 0, -0.5, 0.75 - i * 1.7); bake(b); }
  const ql = []; for (let r = 0; r < 7; r++) for (let i = 0; i < 83; i++) ql.push([-49.2 + i * 1.2, 0.85 - r * 1.85]); const qj = jackSet(QJ, ql);
  const QS = H.grp(); { for (const [a, b] of [[-160, -51.4], [51.4, 79.4]]) { H.add(new THREE.BoxGeometry(b - a, 1.42, 16), fm, QS, (a + b) / 2, 0.71, ZF - 8, {}); } gable(QS, 62, -9.5, 8, 8, 9, wallsC[1], roofs[0], 'z', 1.42); gable(QS, 72, -9.5, 7.4, 7, 9, wallsC[4], roofs[1], 'z', 1.42); for (const x of [54, 66, 77]) { H.rod(0.09, 3.6, 'iron', QS, x, 3.2, -0.4); H.add(new THREE.SphereGeometry(0.28, 12, 10), lampM, QS, x, 5.1, -0.4); } for (let i = 0; i < 5; i++) H.turned([[0, 0], [0.34, 0], [0.44, 0.45], [0.34, 0.9], [0, 0.9]], 'wood', QS, 56 + i * 0.95, 1.42, 0.3); bake(QS); }

  // ════ НОМЕР ОТЕЛЯ
  const RM = H.grp(); const OUT = H.grp(RM); { const wp = pbr('#7f9a86', 0, 0.9), wp2 = pbr('#8aa591', 0, 0.9), w = H.grp(RM);
    // стена с окном: проём x −0,85…0,85, y 1,05…2,95
    for (const s of [-1, 1]) { for (let k = 0; k < 9; k++) H.add(new THREE.BoxGeometry(0.34, 4, 0.2), k % 2 ? wp : wp2, w, s * (1.02 + k * 0.34), 2, -1.3); } H.add(new THREE.BoxGeometry(1.7, 1.05, 0.2), wp, w, 0, 0.52, -1.3); H.add(new THREE.BoxGeometry(1.7, 1.05, 0.2), wp, w, 0, 3.48, -1.3); H.add(new THREE.BoxGeometry(9, 0.2, 9), 'white', w, 0, 4.1, 2.5); H.add(new THREE.BoxGeometry(9, 0.2, 9), dplank, w, 0, -0.1, 2.5); H.add(new THREE.BoxGeometry(9, 0.5, 0.1), dplank, w, 0, 0.25, -1.17); for (const s of [-1, 1]) H.add(new THREE.BoxGeometry(0.2, 4, 9), wp, w, s * 3.4, 2, 2.5);
    for (const s of [-1, 1]) H.bbox(0.12, 2.06, 0.3, 'white', w, s * 0.85, 2, -1.2); H.bbox(1.9, 0.12, 0.3, 'white', w, 0, 2.99, -1.2); H.bbox(2.1, 0.1, 0.5, 'white', w, 0, 1.03, -1.1); H.bbox(0.06, 1.9, 0.08, 'white', w, 0, 2, -1.24, {b: 0.015}); H.bbox(1.7, 0.06, 0.08, 'white', w, 0, 2.1, -1.24, {b: 0.015});
    const cur = pbr('#a8443a', 0, 0.8); for (const s of [-1, 1]) for (let k = 0; k < 6; k++) H.rod(0.085, 2.5, cur, w, s * (0.88 + k * 0.1), 2.0, -1.0 + 0.05 * (k % 2), 'y', {seg: 14}); H.rod(0.035, 3.1, gold, w, 0, 3.28, -0.98, 'x'); for (const s of [-1.6, 1.6]) H.add(new THREE.SphereGeometry(0.08, 14, 10), gold, w, s, 3.28, -0.98);
    // стол, чай, лампа, ключ
    const tb = H.grp(w, 0, 0, 0.35); H.turned([[0, 0.98], [1.15, 0.98], [1.18, 1.0], [1.18, 1.04], [1.15, 1.06], [0, 1.06]], 'wood', tb, 0, 0, 0, {seg: 72}); H.turned([[0.5, 0], [0.42, 0.12], [0.1, 0.25], [0.12, 0.98]], 'woodDark', tb); H.turned([[0, 1.063], [0.62, 1.063], [0.62, 1.072], [0, 1.072]], 'white', tb, -0.05, 0, 0.35, {seg: 48});
    const cup = H.grp(tb, 0.12, 1.075, 0.5); H.turned([[0.06, 0], [0.2, 0.02], [0.27, 0.05], [0.26, 0.055], [0.06, 0.02]], 'ceramic', cup); H.turned([[0.06, 0.03], [0.09, 0.05], [0.15, 0.13], [0.17, 0.24], [0.16, 0.24], [0.14, 0.13], [0, 0.06]], 'ceramic', cup); H.ring(0.06, 0.016, 'ceramic', cup, 0.21, 0.15, 0, 'z'); H.ring(0.168, 0.006, gold, cup, 0, 0.24, 0); H.add(new THREE.CylinderGeometry(0.152, 0.152, 0.006, 40), 'amber', cup, 0, 0.205, 0); H.rod(0.012, 0.3, 'chrome', cup, -0.2, 0.07, 0.1, 'x');
    const lm = H.grp(tb, -0.6, 1.07, -0.05); H.turned([[0, 0], [0.2, 0], [0.2, 0.04], [0.06, 0.08], [0.05, 0.16], [0.17, 0.26], [0.17, 0.34], [0.06, 0.42]], gold, lm); H.turned([[0.07, 0.42], [0.12, 0.52], [0.07, 0.72], [0.06, 0.92]], 'glass', lm); H.turned([[0.1, 0.92], [0.34, 0.6], [0.35, 0.58]], new THREE.MeshStandardMaterial({color: '#f3e3b8', emissive: '#ffb45a', emissiveIntensity: 0.35, side: 2, roughness: 0.8}), lm);
    const ky = H.grp(tb, 0.62, 1.085, 0.42); ky.rotation.y = 0.5; H.ring(0.07, 0.018, gold, ky, 0, 0, 0); H.rod(0.017, 0.28, gold, ky, 0.2, 0, 0, 'x'); H.bbox(0.05, 0.02, 0.1, gold, ky, 0.31, 0, 0.05, {b: 0.005}); H.bbox(0.3, 0.03, 0.18, 'red', ky, -0.24, 0, 0.05, {b: 0.01}); H.bbox(0.5, 0.05, 0.36, dplank, tb, -0.5, 1.1, 0.62, {b: 0.01}); H.bbox(0.46, 0.03, 0.32, 'white', tb, -0.49, 1.14, 0.62, {b: 0.005});
    bake(w); // за окном: улица и дома напротив — они «уходят вниз»
    const o = H.grp(OUT); H.add(new THREE.PlaneGeometry(160, 90), K.M('mudC'), o, 0, -7.5, -48, {rot: [-Math.PI / 2, 0, 0], cast: false}); const cc = ['#e8c67c', '#cf8a68', '#a8c3b4', '#e9e0cc', '#c8694e']; for (let i = 0; i < 9; i++) { const x = -18 + i * 4.6; gable(o, x, -16, 4.3, 7.8 + (i * 3 % 4) * 0.5, 7, pbr(cc[i % 5], 0, 0.8), roofs[i % 3], 'z', -7.5); for (const a of [-1, 1]) for (const y of [-3, -0.9]) win(o, x + a, y, -12.45, 0.8, 1.2, cityG, 'z', {fr: M.white, plain: 1}); } for (let i = 0; i < 16; i++) gable(o, -40 + i * 5.4, -34 - (i % 3) * 6, 4.8, 8 + (i % 4), 7, wallsC[i % 6], roofs[(i + 1) % 3], i % 2 ? 'x' : 'z', -7.5); H.add(new THREE.BoxGeometry(2.4, 12, 2.4), wallsC[0], o, 3.2, -0.5, -30); H.add(new THREE.ConeGeometry(2.1, 7, 4), roofs[2], o, 3.2, 8.8, -30, {rot: [0, Math.PI / 4, 0]}); bake(o); }
  const tea = H.vapor(RM, 0.12, 1.3, 0.85, {s: 0.24, op: 0.5, n: 7}); const rl = new THREE.PointLight('#ffd9a0', 6, 9, 1.6); rl.position.set(1.4, 2.9, 3.2); RM.add(rl);

  // ════ СПАЛЬНЫЙ ВАГОН
  const TG = H.grp(), CARS = H.grp(TG), carW = pane(); { const body = pbr('#3a8063', 0.15, 0.34, {phys: 1, clearcoat: 0.8}), rf = pbr('#4a3a34', 0.1, 0.6);
    const one = H.grp(), c = H.grp(one); const L = 18, zs = 1.45;
    H.bbox(L, 0.36, 2.9, 'woodDark', c, 0, 1.28, 0); H.bbox(L, 1.05, 0.12, body, c, 0, 1.95, zs); H.bbox(L, 0.55, 0.12, body, c, 0, 4.0, zs); H.bbox(L, 3, 0.12, body, c, 0, 2.8, -zs); for (const s of [-1, 1]) H.bbox(0.14, 3, 2.9, body, c, s * (L / 2 - 0.07), 2.8, 0);
    for (let i = 0; i < 8; i++) H.bbox(0.5, 1.3, 0.12, body, c, -8.75 + i * 2.5, 3.1, zs, {b: 0.03}); for (const y of [2.42, 3.78, 1.5]) H.add(new THREE.BoxGeometry(L, 0.05, 0.05), gold, c, 0, y, zs + 0.08); H.add(new THREE.BoxGeometry(7, 0.34, 0.03), label('PULLMAN', 7, 0.34, '#23493a', '#e8c36a', 'bold 44px Georgia, serif'), c, 0, 4.02, zs + 0.08);
    const rs = new THREE.Shape(); rs.moveTo(-1.65, 0); rs.quadraticCurveTo(-1.3, 0.42, -0.8, 0.46); rs.lineTo(-0.8, 0.86); rs.quadraticCurveTo(0, 1.05, 0.8, 0.86); rs.lineTo(0.8, 0.46); rs.quadraticCurveTo(1.3, 0.42, 1.65, 0); rs.closePath(); const rg = new THREE.ExtrudeGeometry(rs, {depth: L + 0.7, bevelEnabled: false}); rg.rotateY(Math.PI / 2); H.add(rg, rf, c, -L / 2 - 0.35, 4.28, 0); for (let i = 0; i < 9; i++) H.add(new THREE.BoxGeometry(1.1, 0.24, 0.05), carW, c, -8 + i * 2, 4.94, 0.83, {cast: false});
    // внутри: койки в два яруса, занавески, лампы
    const wl = pbr('#c99a5f', 0, 0.6, {emissive: '#b5702a', emissiveIntensity: 0.7}), sh = pbr('#f6efe0', 0, 0.8, {emissive: '#a07a48', emissiveIntensity: 0.6}), bl = [pbr('#a8362c', 0, 0.8, {emissive: '#7a1c12', emissiveIntensity: 0.6}), pbr('#2f6fb0', 0, 0.8, {emissive: '#1c4a80', emissiveIntensity: 0.6})], cu = pbr('#8a2f2a', 0, 0.8, {emissive: '#30100c', emissiveIntensity: 0.6}); H.add(new THREE.BoxGeometry(L - 0.4, 2.7, 0.1), wl, c, 0, 2.85, -0.9, {cast: false}); H.add(new THREE.BoxGeometry(L - 0.4, 0.08, 2.4), wl, c, 0, 4.24, 0, {cast: false});
    for (let i = 0; i < 7; i++) { const x = -7.5 + i * 2.5; for (const [y, k] of [[2.32, 0], [3.28, 1]]) { H.bbox(2.1, 0.12, 1.1, dplank, c, x, y - 0.1, 0.45); H.bbox(2.0, 0.2, 1.05, sh, c, x, y + 0.04, 0.45, {b: 0.06}); H.bbox(1.35, 0.26, 1.1, bl[(i + k) % 2], c, x + 0.3, y + 0.1, 0.46, {b: 0.09}); H.bbox(0.5, 0.2, 0.7, sh, c, x - 0.7, y + 0.22, 0.45, {b: 0.08}); } for (let k = 0; k < 3; k++) H.rod(0.06, 1.35, cu, c, x - 0.96 + k * 0.1, 3.1, 1.16, 'y', {seg: 10}); }
    for (const b of [-6.2, 6.2]) { H.bbox(3.6, 0.3, 2.1, 'iron', c, b, 0.92, 0); for (const w of [-1.15, 1.15]) for (const z of [-0.78, 0.78]) H.turned([[0.1, -0.08], [0.42, -0.08], [0.46, -0.05], [0.46, 0.05], [0.42, 0.08], [0.1, 0.08]], 'steel', c, b + w, 0.5, z, {rot: [Math.PI / 2, 0, 0], seg: 36}); for (const z of [0.95]) H.bbox(3, 0.16, 0.12, 'iron', c, b, 0.62, z); }
    for (const s of [-1, 1]) H.rod(0.12, 1.2, 'iron', c, s * 9.3, 1.05, 0, 'x'); bake(c); for (let i = -2; i <= 2; i++) { const g = i ? one.clone() : one; g.position.x = i * 19.4; CARS.add(g); } }
  const TGR = H.grp(TG); { H.add(new THREE.BoxGeometry(700, 0.09, 0.1), 'steel', TGR, 0, 0, 0.78); H.add(new THREE.BoxGeometry(700, 0.09, 0.1), 'steel', TGR, 0, 0, -0.78); for (let i = 0; i < 160; i++) H.add(new THREE.BoxGeometry(0.34, 0.18, 2.7), dplank, TGR, -80 + i, -0.13, 0); H.add(new THREE.PlaneGeometry(1400, 900), K.M('leafDark'), TGR, 0, -0.55, -430, {rot: [-Math.PI / 2, 0, 0], cast: false}); const s = new THREE.Shape([[-3.4, -0.6], [3.6, -0.6], [2, -0.2], [-2, -0.2]].map((a) => new THREE.Vector2(...a))), g = new THREE.ExtrudeGeometry(s, {depth: 700, bevelEnabled: false}); g.rotateY(Math.PI / 2); g.translate(-350, 0, 0); H.add(g, K.M('gravel'), TGR, 0, 0, 0); H.add(new THREE.BoxGeometry(700, 40, 1), K.M('soilA'), TGR, 0, -20.56, 19.4);
    const r = rnd(3); for (let i = 0; i < 420; i++) { const x = -45 + r() * 90, z = 3 + r() * 14, h = 0.4 + r() * 0.8; H.add(new THREE.ConeGeometry(0.12 + r() * 0.12, h, 4), K.M(i % 3 ? 'leaf' : 'leaf2'), TGR, x, -0.55 + h / 2, z, {rot: [(r() - 0.5) * 0.4, r() * 3, (r() - 0.5) * 0.4]}); } for (let i = 0; i < 60; i++) { const s2 = 0.2 + r() * 0.5; H.add(blob(s2, i, 0.25, 1.5, 1.3, 0.75, 1, 0), K.M('stone'), TGR, -45 + r() * 90, -0.45, 3.4 + r() * 13); }
    for (let i = 0; i < 26; i++) { const x = -90 + i * 7 + r() * 4, z = -7 - r() * 16, q = 1 + r() * 1.3; H.add(blob(q, 500 + i, 0.2, 1.5, 1.3, 0.8, 1), K.M(i % 2 ? 'leaf' : 'leafDark'), TGR, x, 0.2, z); } for (let i = 0; i < 46; i++) { const x = -150 + i * 6.6 + r() * 4, h = 6 + r() * 6; gable(TGR, x, -70 - r() * 40, 6, h, 7, wallsC[i % 6], roofs[i % 3], 'x', -0.55); H.add(new THREE.BoxGeometry(1.1, 1.5, 0.1), cityG, TGR, x, 3, -66 + 0, {cast: false}); } bake(TGR); }

  const clouds = [cloud(sky, -260, 200, -800, 32, 51), cloud(sky, 120, 270, -860, 36, 52), cloud(sky, 380, 170, -760, 26, 53), cloud(sky, -520, 230, -800, 26, 54), cloud(sky, 20, 150, -900, 24, 55)];
  const off = new THREE.Vector3(), MAIN = [HG, JG, faceA, slabA, LEFT, ROW, STR, LAMPS], QUA = [QG, QJ, faceQ, slabQ, QS], up0 = RISE;
  const animate = (q) => {
    const t = q.t ?? 0, set = Math.round(q.set ?? 0), A = set === 0, Q = set === 1;
    MAIN.forEach((g) => (g.visible = A)); QUA.forEach((g) => (g.visible = Q)); RM.visible = set === 2; TG.visible = set === 3; CITY.visible = lakeW.visible = A || Q; ships.forEach((s, i) => { s.visible = A || Q; s.rotation.z = 0.02 * Math.sin(t * 0.8 + i); s.position.x += 0; });
    if (sun) { const s = [36, 62, 9, 24][set], f = [[q.sx ?? 0, 3, -5], [q.sx ?? 20, 3, -5], [0, 1.5, 0], [0, 1, 0]][set]; off.copy(sun.position).sub(sun.target.position).normalize().multiplyScalar(130); sun.target.position.set(...f); sun.position.copy(sun.target.position).add(off); const c = sun.shadow.camera; Object.assign(c, {left: -s, right: s, top: s, bottom: -s, near: 1, far: 300}); c.updateProjectionMatrix(); }
    lakeW.userData.setT(t); chim.forEach((f) => f(t, A || Q ? 1 : 0));
    const up = q.up ?? 0, dig = q.dig ?? 0, yy = up0 * up; plug.visible = A && dig < 0.999; plug.position.y = -2.47 * sm(dig);
    HG.position.y = yy; if (A) { const a = up * 75.4; jacks(yy - 0.65, a); HS.position.y = yy - 0.65; HS.rotation.y = a; H.slide([jb.plug], q.open ?? 0, {far: 5, gap: 1.15, lift: 0.1, back: 0}); JG.visible = dig > 0.001; }
    if (A) { const p = flagG.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.28 * (p.getX(i) + 1.5) / 3 * Math.sin(p.getX(i) * 2.2 - t * 4)); p.needsUpdate = true; flagG.computeVertexNormals(); } smk.forEach((f) => f(t, A ? 1 : 0));
    const lit = q.lit ?? 0; hot.forEach((m, i) => (m.emissiveIntensity = 0.06 + 1.25 * sm(lit * 2.2 - i * 0.4))); const dk = q.dark ?? 0, gl = q.glow ?? 0; hw.forEach((m, i) => (m.emissiveIntensity = 0.05 + 1.2 * gl * (1 - sm(dk * 7 - [2, 4, 0, 5, 1, 3][i])))); cityG.emissiveIntensity = 0.05 + 0.9 * gl * (1 - 0.7 * dk); qg.forEach((m, i) => (m.emissiveIntensity = i === 2 ? 0.75 : 0.12 + 0.5 * gl)); carW.emissiveIntensity = 1.3; lampM.emissiveIntensity = 0.3 + 1.6 * Math.max(gl, lit);
    // насыпь, труба, вода
    const f = A ? q.fill ?? 0 : 0; setFill(f); cl.visible = f > 0.02 && f < 0.985; if (cl.visible) { const fx = lerp(86, 2, f) + 4.5; for (let i = 0; i < 130; i++) { const u = (t * 1.1 + hs(i, 1)) % 1, x = fx + (hs(i, 2) - 0.5) * 7, h = hAt(x, f), s = 0.05 + 0.13 * hs(i, 3); D.position.set(x, h + 0.1 + 3.4 * (1 - u * u), lerp(-4, 1.2, hs(i, 4))); D.rotation.set(i + t * 2, i * 2, 0); D.scale.set(1.4, 0.8, 1).multiplyScalar((x < 11 || x > 79 ? 0.001 : s) * Math.min(1, u * 6)); D.updateMatrix(); cl.setMatrixAt(i, D.matrix); } cl.instanceMatrix.needsUpdate = true; }
    const pp = q.pipe ?? -1.01, k = sm(Math.max(0, pp)); PG.visible = A && pp > -1; PG.position.set(PX + 90 * Math.max(0, -pp), lerp(PY0, 1.02, k), lerp(1.72, 1.74, k)); PG.rotation.z = lerp(-0.004, -0.0095, k);
    const fw = q.flow ?? 0, bb = q.back ?? 0; wat.scale.x = Math.max(0.01, (PL - 0.3) * Math.max(fw, 0.42 * bb)); wat.visible = fw > 0.01 || bb > 0.01; watB.scale.set(Math.max(0.01, 34 * bb), 1.04, 1); watB.visible = bb > 0.01; fl(t * 0.12, Math.max(fw > 0.5 ? (fw - 0.5) * 2 : 0, 0)); bk(-t * -0.1, bb > 0.2 ? bb : 0); FALL(t, A && fw > 0.9 ? 1 : 0);
    const lv = q.lev ?? 0; dash.visible = A && lv > 0.01; dash.children.forEach((e, i) => { const s = sm(lv * 27 - i); e.scale.x = Math.max(0.001, s); });
    CART.visible = A && f < 0.02; const md = q.mud ?? 1; PUD.visible = A && f < 0.6; PUD.children.forEach((e) => { const s = Math.max(0.01, 0.25 + 0.85 * md); e.scale.set(e.userData.s[0] * s, 1, e.userData.s[1] * s); }); LAMPS.position.y = hAt(16, f) - (f > 0.9 ? 0 : 0);
    if (Q) { const r = q.rq ?? 0; QG.position.y = 1.42 * r; qj(1.42 * r - 0.65, r * 60); }
    if (set === 2) OUT.position.y = -up0 * (q.rm ?? 0); tea(t * 0.7, set === 2 ? 1 : 0); rl.intensity = set === 2 ? 6 : 0;
    CARS.position.x = q.tr ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (1.6 + 0.4 * i); });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
