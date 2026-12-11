// @ts-nocheck
// Мир «Тюльпаномания» (11.12, «Минута знаний!»): Голландия, 1637. Каркас — как zanzibar.ts. 1 ед. = 1 м.
// Дальний берег (z меньше −3): ряд узких домов со ступенчатыми фронтонами, в центре роскошный дом, таверна с вывеской.
// Канал z −3..5. Ближний берег: набережная с вязами, большие весы (луковица против домика), гора товаров «Вице-короля»;
// восточнее (x больше 10) — луг: грядка в разрезе (луковицы в земле, снег), цветное поле тюльпанов, мельница, главный цветок.
// Над каналом — красная линия цены (рост и обвал).
// q: t, tilt (наклон весов, + = луковица вниз), hs (домик падает на чашу 0..1), goods (0..7 товаров падают по одному),
//    vir (полосы на главном цветке 0..1), snow (снег на грядке 0..1), pap (бумажки из таверны 0..1),
//    gr (линия цены 0..1; после 0.8 — обвал)
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeKit, hills, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 0.5;
const WY = -0.7;
const SC = [0, 0, 11], PIV = 6.6, BL = 2.8, ROPE = 3.3;
const HERO = [24, 0, 22.5];
const GP = [-12, 0, 12.5];

export const T = {
  bulb: [-2.8, 4.0, 11], minih: [2.8, 4.4, 11], house: [0, 9, -6], scale: [0, 6.6, 11],
  grain: [-14, 0.9, 12.5], cheese: [-9.6, 1.3, 13.4], bed: [-11.5, 1.0, 15], cup: [-12.1, 3.0, 13.4],
  flower: [24, 2.7, 22.5], field: [20, 0.8, 10], bulbs: [16, 0.5, 24.1], tavern: [7, 6.5, -4.4], sign: [7, 4.6, -2.6],
  graph: [-4, 9.5, -1.2], mill: [32, 9, -16], canal: [-8, 0, 1],
};
export const CAMS = {
  wide: {pos: [10, 9, 36], look: [-2, 4.5, 0], fov: 46},
  scale: {pos: [3.5, 4.8, 27], look: [0, 4.0, 11], fov: 42},
  house: {pos: [-8, 5.5, 23], look: [1, 6.5, -3], fov: 46},
  goods: {pos: [-7.5, 5.2, 24], look: [-12, 1.6, 12.5], fov: 42},
  flower: {pos: [26.4, 2.9, 27], look: [24, 2.35, 22.5], fov: 38},
  field: {pos: [30, 6.5, 34], look: [20, 1.2, 12], fov: 44},
  bed: {pos: [16.5, 1.8, 31], look: [16, 1.4, 24], fov: 44},
  bed2: {pos: [15.5, 1.6, 29.2], look: [15.5, 1.3, 24], fov: 44},
  tavern2: {pos: [10, 5.4, 8], look: [6.5, 4.5, -3.2], fov: 44},
  graph2: {pos: [-9.5, 8.2, 35.5], look: [-9.5, 7.6, -2], fov: 50},
  flower0: {pos: [22.06, 3.1, 26.67], look: [24, 2.3, 22.5], fov: 40},
  tavern: {pos: [11.5, 4.6, 11], look: [6.5, 4.2, -3.2], fov: 44},
  graph: {pos: [-9.5, 7.5, 34], look: [-9.5, 7.5, -2], fov: 50},
  calm: {pos: [-7, 4.4, 26], look: [0.5, 4.0, 11], fov: 44},
  cover: {pos: [5, 5.5, 28], look: [0, 4.2, 11], fov: 44},
};
export const ORBITS = {
  hook: {c: [0, 3.8, 11], r: [26, 16], h: [8, 2.6], a: [-80, 18], fov: 44},
  mid: {c: [24, 2.3, 22.5], r: [9, 4.6], h: [3, 0.8], a: [60, -25], fov: 40},
  fin: {c: [0, 3.8, 11], r: [16, 26], h: [2.6, 8], a: [18, -80], fov: 44},
};

export function build(scene, sky) {
  const K = makeKit(scene, {cobble: '#bfb3a3', quay: '#8e5a44', brickA: '#9c4a36', brickB: '#6e4636', ochre: '#c99a5a', cream: '#ece0c6',
    sage: '#86907c', soot: '#4a4440', stoneW: '#efe6d2', frame: '#f6f1e6', glassD: '#3b4656', gold: '#d8b24a', brass: '#c49a4a',
    tulR: '#d8323a', tulY: '#f2c230', tulP: '#e87aa8', tulW: '#f6efe0', tulV: '#7a4aa0', stem: '#4f9a4a', bulb: '#c79a62', bulbD: '#9a6a3c',
    sack: '#d9c49a', wine: '#6a2a2e', beer: '#a8774f', hoop: '#4a4a50', butter: '#f2d77a', edam: '#c8322b', silver: '#dfe4ea',
    blanket: '#3f6fb0', paper: '#f7f1e1', price: '#d8323a', soilD: '#5a4032', delft: '#2f5aa8', grass: '#8fbf5c', millW: '#7a5a48'});
  const {add, box, cyl, tube, cloud, blob, smoke} = K;
  const DS = {side: THREE.DoubleSide};

  // ── земля: набережная, луг, канал, дно, плоский горизонт
  { const g = new THREE.PlaneGeometry(60, 40); g.rotateX(-Math.PI / 2); add(g, 'cobble', -20, 0, 25, {cast: false}); }
  { const g = new THREE.PlaneGeometry(150, 53); g.rotateX(-Math.PI / 2); add(g, 'grass', 85, -0.02, 23.5, {cast: false}); }
  { const g = new THREE.PlaneGeometry(60, 9); g.rotateX(-Math.PI / 2); add(g, 'cobble', -20, 0, -7.5, {cast: false}); }
  { const g = new THREE.PlaneGeometry(260, 120); g.rotateX(-Math.PI / 2); add(g, 'grass', 0, -0.02, -63, {cast: false}); }
  const wM = K.M('water', {water: 1, opacity: 0.88, smooth: true});
  { const g = new THREE.PlaneGeometry(90, 8); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, wM); m.position.set(-35, WY, 1); m.renderOrder = 5; scene.add(m); }
  { const g = new THREE.PlaneGeometry(90, 8); g.rotateX(-Math.PI / 2); add(g, 'soilD', -35, -2.4, 1, {cast: false}); }
  for (const z of [-3.15, 5.15]) box(90, 2.6, 0.3, 'quay', -35, -1.2, z, {r: 0.03, cast: false});
  box(0.3, 2.6, 8.6, 'quay', 10.15, -1.2, 1, {r: 0.03, cast: false});
  for (const z of [-3.1, 5.1]) box(90, 0.16, 0.5, 'stoneW', -35, 0.06, z, {r: 0.03, cast: false});
  hills(K, 'hillFar', -80, -170, (x, z) => 0.6 + 2.2 * sm((-z - 80) / 70) * (0.6 + 0.4 * Math.sin(x * 0.03)) + 0.5 * vnoise(x * 0.06, 2, z * 0.06), 5);

  // ── дома со ступенчатыми фронтонами: тела, фронтоны, окна (инстансы), двери, балки-лебёдки
  const WINF = [], WING = [];
  const canalHouse = (x, z, w, h, role, o = {}) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); (o.parent || scene).add(g); g.scale.setScalar(o.s || 1);
    const P = {parent: g};
    const d = 8;
    box(w, h, d, role, 0, h / 2, -d / 2, {...P, r: 0.03});
    const gh = o.gh ?? w * 0.75, n = o.steps ?? 4;
    const tri = new THREE.Shape(); tri.moveTo(-w / 2 + 0.05, 0); tri.lineTo(w / 2 - 0.05, 0); tri.lineTo(0, gh); tri.closePath();
    const tg = new THREE.ExtrudeGeometry(tri, {depth: d - 0.4, bevelEnabled: false}); tg.translate(0, h, -d);
    add(tg, o.roof || 'roof', 0, 0, 0, P);
    for (let i = 0; i < n; i++) { const ww = w * (1 - i / n) + 0.02; box(ww, gh / n, 0.42, role, 0, h + (i + 0.5) * gh / n, 0.0, {...P, r: 0.02}); box(ww + 0.12, 0.1, 0.5, 'stoneW', 0, h + (i + 1) * gh / n + 0.04, 0.0, {...P, r: 0.02, cast: false}); }
    box(w + 0.16, 0.18, 0.55, 'stoneW', 0, h + 0.05, 0.0, {...P, r: 0.02, cast: false});
    box(0.16, 0.16, 0.9, 'woodDark', 0, h + gh - gh / n * 0.4, 0.5, {...P, r: 0.01});
    box(1.0, 1.9, 0.12, o.door || 'door', o.dx ?? 0, 0.95, 0.06, {...P, r: 0.02});
    if (!o.noWin) { const fl = Math.max(2, Math.floor((h - 0.6) / 1.9)), nc = Math.max(2, Math.round(w / 1.5));
      for (let f = 0; f < fl; f++) for (let c = 0; c < nc; c++) { const wx = x + (-w / 2 + w * (c + 0.5) / nc), wy = 2.6 + f * 1.9;
        if (f === 0 && Math.abs(wx - x - (o.dx ?? 0)) < 0.8) continue; if (wy > h - 0.6) continue; WINF.push([wx, wy, z + 0.07]); WING.push([wx, wy, z + 0.13]); }
      const gw = gh > 2.2 ? 1 : 0; if (gw) { WINF.push([x, h + gh * 0.35, z + 0.25]); WING.push([x, h + gh * 0.35, z + 0.31]); } }
    return g;
  };
  const HZ = -3.6;
  { const r = rnd(5), roles = ['brickA', 'brickB', 'ochre', 'cream', 'sage', 'soot', 'brickA', 'brickB'];
    let x = -46; while (true) { const w = 3.6 + r() * 1.6; if (x + w > -4.9) break;
      const h = 7 + r() * 4.2, cx = x + w / 2; canalHouse(cx, HZ - r() * 0.3, w, h, roles[Math.floor(r() * roles.length)], {gh: w * (0.7 + r() * 0.25), steps: 3 + Math.floor(r() * 3)}); x += w + 0.08; } }
  canalHouse(7, HZ, 4.4, 8.4, 'brickB', {gh: 3.4, door: 'dark', dx: -0.8});
  // роскошный дом в центре
  canalHouse(0, HZ, 9.6, 11.5, 'stoneW', {gh: 5, steps: 5, door: 'woodDark', roof: 'soot'});
  add(new THREE.SphereGeometry(0.35, 10, 8), 'gold', 0, 11.5 + 5 + 0.3, HZ + 0.1);
  for (const s of [-1, 1]) cyl(0.16, 0.18, 11.4, 'cream', s * 4.6, 5.7, HZ + 0.25, {seg: 8});
  box(3.2, 0.3, 1.6, 'stoneW', 0, 0.15, HZ + 0.8, {r: 0.03}); box(2.6, 0.3, 1.0, 'stoneW', 0, 0.45, HZ + 0.55, {r: 0.03});
  // окна
  { const fg = new THREE.BoxGeometry(0.95, 1.35, 0.16), gg = new THREE.BoxGeometry(0.72, 1.12, 0.08), m4 = new THREE.Matrix4();
    const fi = new THREE.InstancedMesh(fg, K.M('frame'), WINF.length), gi = new THREE.InstancedMesh(gg, K.M('glassD'), WING.length);
    WINF.forEach((p, i) => { m4.makeTranslation(p[0], p[1], p[2]); fi.setMatrixAt(i, m4); }); WING.forEach((p, i) => { m4.makeTranslation(p[0], p[1], p[2]); gi.setMatrixAt(i, m4); });
    for (const im of [fi, gi]) { im.frustumCulled = false; im.castShadow = false; scene.add(im); } }
  // вывеска таверны: кронштейн и доска с нарисованным тюльпаном
  box(0.12, 0.12, 2.0, 'woodDark', 7, 4.9, HZ + 1.0, {r: 0.01});
  const sign = new THREE.Group(); sign.position.set(7, 4.85, HZ + 1.8); scene.add(sign);
  box(1.5, 1.0, 0.1, 'wood', 0, -0.55, 0, {parent: sign, r: 0.02});
  add(new THREE.CircleGeometry(0.28, 12), 'tulR', 0, -0.48, 0.07, {parent: sign, cast: false});
  box(0.05, 0.35, 0.02, 'stem', 0, -0.85, 0.07, {parent: sign, r: 0.005, cast: false});
  const tavLamp = add(new THREE.SphereGeometry(0.16, 8, 6), 'lamp', 5.6, 2.5, HZ + 0.35, {cast: false, mat: {emissive: 1, ei: 1.2}});
  // лодки у набережной и мост
  for (const [x, z, L] of [[-22, 3.7, 6], [-35, -1.6, 5], [4.5, -1.7, 4.5]]) { const g = new THREE.Group(); g.position.set(x, WY, z); scene.add(g);
    const sh = new THREE.Shape(); sh.moveTo(-L / 2, 0.15); sh.lineTo(L / 2 - 0.5, 0.15); sh.lineTo(L / 2, 0.9); sh.lineTo(-L / 2 - 0.2, 0.9); sh.closePath();
    const eg = new THREE.ExtrudeGeometry(sh, {depth: 1.6, bevelEnabled: false}); eg.translate(0, -0.35, -0.8); add(eg, 'woodDark', 0, 0, 0, {parent: g});
    box(L * 0.9, 0.06, 1.4, 'wood', 0, 0.56, 0, {parent: g, r: 0.01}); box(1.1, 0.5, 0.9, 'sack', -L * 0.15, 0.85, 0, {parent: g, r: 0.12}); }
  { const BX = -28; box(4, 0.4, 8.8, 'quay', BX, 0.55, 1, {r: 0.04}); for (const s of [-1, 1]) { box(0.25, 0.7, 8.8, 'stoneW', BX + s * 1.9, 1.1, 1, {r: 0.03}); box(1.2, 3.2, 1.2, 'quay', BX + s * 1.6, -0.9, 1, {r: 0.03, cast: false}); } }
  // вязы на набережной и фонари
  { const r = rnd(9); for (const x of [-40, -33, -26, -19, -5.5]) K.tree(x + r() * 0.6, 0, 6.6 + r() * 0.4, 3.2 + r(), 1.05, 40 + x); }
  for (const x of [-30, -16, -7, 7]) { cyl(0.06, 0.08, 3.0, 'dark', x, 1.5, 5.9, {seg: 6}); add(new THREE.SphereGeometry(0.2, 8, 6), 'lamp', x, 3.15, 5.9, {cast: false, mat: {emissive: 1, ei: 0.9}}); }

  // ── весы
  box(2.4, 0.6, 2.4, 'stoneW', SC[0], 0.3, SC[2], {r: 0.05}); box(1.6, 0.5, 1.6, 'stoneW', SC[0], 0.85, SC[2], {r: 0.05});
  cyl(0.24, 0.32, PIV - 1.1, 'woodDark', SC[0], 1.1 + (PIV - 1.1) / 2, SC[2], {seg: 10});
  add(new THREE.SphereGeometry(0.34, 12, 8), 'brass', SC[0], PIV, SC[2]);
  { const arc = new THREE.TorusGeometry(0.9, 0.05, 6, 24, Math.PI * 0.5); arc.rotateZ(Math.PI * 0.25); add(arc, 'brass', SC[0], PIV, SC[2] - 0.2, {cast: false}); }
  const beam = new THREE.Group(); beam.position.set(SC[0], PIV, SC[2]); scene.add(beam);
  box(BL * 2 + 0.4, 0.26, 0.3, 'brass', 0, 0, 0, {parent: beam, r: 0.06});
  box(0.08, 1.1, 0.08, 'dark', 0, 0.6, 0.2, {parent: beam, r: 0.01});
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.22, 10, 8), 'brass', s * (BL + 0.25), 0, 0, {parent: beam});
  const mkPan = () => { const g = new THREE.Group(); scene.add(g);
    const pg = new THREE.CylinderGeometry(1.25, 0.95, 0.3, 20, 1); add(pg, 'brass', 0, 0, 0, {parent: g});
    const ropes = []; for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2 + 0.5; const m = cyl(0.03, 0.03, 1, 'rope', 0, 0, 0, {parent: g, seg: 5, cast: false}); m.userData.a = a; ropes.push(m); }
    g.userData.ropes = ropes; return g; };
  const panL = mkPan(), panR = mkPan();
  // огромная луковица на левой чаше
  const bulbGeo = (s = 1) => { const pts = [[0, 0], [0.35, 0.04], [0.72, 0.25], [0.85, 0.55], [0.78, 0.9], [0.52, 1.25], [0.22, 1.55], [0.06, 1.8], [0, 1.85]].map(([x, y]) => new THREE.Vector2(x * s, y * s)); return new THREE.LatheGeometry(pts, 14); };
  const bulbG = new THREE.Group(); panL.add(bulbG); bulbG.position.y = 0.12; bulbG.scale.setScalar(0.85);
  add(bulbGeo(1), 'bulb', 0, 0, 0, {parent: bulbG});
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; const sk = new THREE.LatheGeometry([[0.8, 0.5], [0.84, 0.75], [0.6, 1.2], [0.25, 1.55]].map(([x, y]) => new THREE.Vector2(x * 1.04, y)), 3, a, 0.5); add(sk, 'bulbD', 0, 0, 0, {parent: bulbG, mat: DS}); }
  for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; tube([[Math.cos(a) * 0.2, 0.06, Math.sin(a) * 0.2], [Math.cos(a) * 0.5, 0.05, Math.sin(a) * 0.5], [Math.cos(a) * 0.75, 0.04, Math.sin(a) * 0.75]], 0.025, 'sack', {parent: bulbG, n: 6, rs: 4, cast: false}); }
  tube([[0, 1.8, 0], [0.05, 2.15, 0.02], [0.02, 2.45, 0]], 0.07, 'stem', {parent: bulbG, n: 8, rs: 6});
  // домик на правой чаше (падает сверху)
  const mini = canalHouse(0, 0, 4.8, 8, 'stoneW', {gh: 3.2, steps: 4, s: 0.27, noWin: true, roof: 'soot', door: 'woodDark'});
  panR.add(mini); mini.position.set(0, 0.16, 1.08);
  for (const [dx, dy] of [[-0.9, 3.4], [0.9, 3.4], [-0.9, 5.4], [0.9, 5.4], [0, 7.2], [0.9, 1.5]]) { box(0.8, 1.1, 0.16, 'frame', dx, dy, 0.08, {parent: mini, r: 0.01, cast: false}); box(0.6, 0.9, 0.1, 'glassD', dx, dy, 0.15, {parent: mini, r: 0.01, cast: false}); }
  // делфтская ваза с тюльпаном у весов
  { const vp = [[0, 0], [0.45, 0.05], [0.6, 0.4], [0.55, 0.9], [0.32, 1.25], [0.36, 1.45], [0.3, 1.5]].map(([x, y]) => new THREE.Vector2(x, y));
    add(new THREE.LatheGeometry(vp, 14), 'delft', -2.6, 0, 14.2, {mat: DS});
    for (const y of [0.4, 0.95]) { const tr = new THREE.TorusGeometry(y < 0.5 ? 0.6 : 0.52, 0.035, 5, 20); tr.rotateX(Math.PI / 2); add(tr, 'white', -2.6, y, 14.2, {cast: false}); } }

  // ── тюльпан: лепестки токарные (вывернутые), стебель, листья
  const CUP = [[0.02, 0], [0.26, 0.06], [0.4, 0.28], [0.44, 0.58], [0.38, 0.88], [0.3, 1.02]].map(([x, y]) => new THREE.Vector2(x, y));
  const petal = (a, len, rs = 1) => new THREE.LatheGeometry(CUP.map((v) => new THREE.Vector2(v.x * rs, v.y)), 4, a - len / 2, len);
  const fullCup = () => { const L = []; for (let k = 0; k < 6; k++) L.push(petal(k * Math.PI / 3, Math.PI / 3 * 1.25, k % 2 ? 0.95 : 1)); return mergeGeometries(L.map((g) => g.toNonIndexed())); };
  const flames = (rs) => { const L = []; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; L.push(new THREE.LatheGeometry(CUP.slice(1).map((v, i) => new THREE.Vector2(v.x * (k % 2 ? 0.97 : 1.03) * rs, v.y * 0.98)), 2, a - 0.11 + 0.05 * Math.sin(k * 3), 0.22).toNonIndexed()); } return mergeGeometries(L); };
  // поле: полосы цветов, в красной полосе — пёстрые
  { const cupG = fullCup(), flG = flames(1), stemG = new THREE.CylinderGeometry(0.025, 0.03, 1, 5); stemG.translate(0, 0.5, 0);
    const bands = [['tulR', 12, 15], ['tulY', 15.4, 18.4], ['tulP', 18.8, 21.8], ['tulW', 22.2, 25.2], ['tulV', 25.6, 28.6], ['tulR', 29, 32]];
    const P = {}, S = [], STR = []; const r = rnd(77);
    for (const [c, x0, x1] of bands) for (let x = x0; x <= x1; x += 0.75) for (let z = 3; z <= 19; z += 0.5) {
      const p = [x + (r() - 0.5) * 0.15, 0, z + (r() - 0.5) * 0.15], s = 0.32 + r() * 0.06, h = 0.55 + r() * 0.15;
      S.push([p, h]); const striped = c === 'tulR' && x0 < 13 && r() < 0.12; (striped ? STR : (P[c] ??= [])).push([p, s, h]); }
    const q = new THREE.Quaternion(), e = new THREE.Euler(), m4 = new THREE.Matrix4(), V = (a) => new THREE.Vector3(...a);
    const inst = (geo, role, list, f, o = {}) => { const im = new THREE.InstancedMesh(geo, K.M(role, o), list.length); list.forEach((it, i) => { f(it, i); im.setMatrixAt(i, m4); }); im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; scene.add(im); return im; };
    const cupM = ([p, s, h], i) => { e.set(hash3(i, 1, 2) * 0.2 - 0.1, hash3(i, 3, 1) * 6, hash3(i, 2, 5) * 0.2 - 0.1); q.setFromEuler(e); m4.compose(V([p[0], h, p[2]]), q, new THREE.Vector3(s, s * 0.9, s)); };
    for (const c in P) inst(cupG, c, P[c], cupM, DS);
    inst(cupG, 'tulW', STR, cupM, DS); inst(flG, 'tulR', STR, cupM, DS);
    inst(stemG, 'stem', S, ([p, h]) => { m4.compose(V(p), q.identity(), new THREE.Vector3(1, h, 1)); });
    const lg = new THREE.PlaneGeometry(0.5, 0.06); lg.translate(0.25, 0, 0);
    { const g = new THREE.PlaneGeometry(22, 17); g.rotateX(-Math.PI / 2); add(g, 'soilD', 22, 0.01, 11, {cast: false}); }
    for (let z = 3; z <= 19; z += 1.0) box(20.6, 0.08, 0.22, 'stem', 22, 0.05, z + 0.25, {r: 0.02, cast: false, recv: true});
  }
  // главный цветок: лепестки (краснеют → кремовые) и языки пламени (растут снизу)
  const hero = new THREE.Group(); hero.position.set(...HERO); scene.add(hero);
  tube([[0, 0, 0], [0.05, 1.0, 0.02], [0, 1.8, 0]], 0.06, 'stem', {parent: hero, n: 10, rs: 6});
  for (const s of [-1, 1]) { const lf = add(blob(0.5, 7 + s, 0.1, 1.2, 0.35, 1.6, 0.12), 'stem', s * 0.22, 0.65, 0, {parent: hero}); lf.rotation.z = -s * 0.35; }
  const hp = new THREE.Group(); hp.position.y = 1.75; hp.scale.setScalar(1.25); hero.add(hp);
  const hM = K.M('tulR', DS).clone(); const cRed = new THREE.Color('#d8323a'), cCream = new THREE.Color('#f6efe0');
  add(fullCup(), 'tulR', 0, 0, 0, {parent: hp, material: hM});
  const hfl = add(flames(1), 'tulR', 0, 0, 0, {parent: hp, mat: DS});
  const hfl2 = add(flames(0.985), 'edam', 0, 0, 0, {parent: hp, mat: DS}); hfl2.rotation.y = 0.12; hfl2.scale.set(0.99, 1, 0.99);
  // грядка в разрезе: земля, луковицы с корнями, таблички, снег
  const BX0 = 11, BX1 = 21, BZ = 24, BT = 1.0;
  box(BX1 - BX0, BT, 3, 'soilD', (BX0 + BX1) / 2, BT / 2, BZ - 1.5, {r: 0.03});
  box(BX1 - BX0 + 0.2, 0.3, 3.2, 'woodDark', (BX0 + BX1) / 2, 0.15, BZ - 1.5, {r: 0.03});
  box(BX1 - BX0 - 0.1, 0.3, 0.06, 'soil', (BX0 + BX1) / 2, BT - 0.17, BZ + 0.02, {r: 0.01, cast: false});
  { const bg = bulbGeo(0.36); for (let i = 0; i < 7; i++) { const x = BX0 + 0.8 + i * 1.4; add(bg, 'bulb', x, 0.3, BZ - 0.02);
      for (let k = 0; k < 4; k++) tube([[x - 0.1 + k * 0.07, 0.33, BZ + 0.0], [x - 0.2 + k * 0.13, 0.2, BZ + 0.02], [x - 0.3 + k * 0.2, 0.08, BZ + 0.03]], 0.012, 'sack', {n: 5, rs: 3, cast: false});
      cyl(0.03, 0.03, 0.9, 'wood', x, BT + 0.4, BZ - 0.5, {seg: 5}); box(0.42, 0.26, 0.04, 'paper', x, BT + 0.8, BZ - 0.47, {r: 0.01}); } }
  const snowB = box(BX1 - BX0 - 0.05, 0.3, 2.95, 'snow', (BX0 + BX1) / 2, BT - 0.16, BZ - 1.5, {r: 0.05, cast: false});
  // мельница
  { const MX = 32, MZ = -16; add(new THREE.CylinderGeometry(1.9, 3.0, 9, 8), 'millW', MX, 4.5, MZ); add(new THREE.ConeGeometry(2.2, 2.0, 8), 'soot', MX, 10, MZ);
    box(4.6, 0.2, 4.6, 'wood', MX, 2.6, MZ, {r: 0.02}); }
  const sails = new THREE.Group(); sails.position.set(32, 9.6, -13.6); scene.add(sails);
  for (let k = 0; k < 4; k++) { const g = new THREE.Group(); g.rotation.z = k * Math.PI / 2; sails.add(g); box(0.18, 7, 0.12, 'woodDark', 0, 3.6, 0, {parent: g, r: 0.02}); box(1.3, 5.4, 0.06, 'cream', 0.72, 4.3, 0.05, {parent: g, r: 0.01}); }
  cyl(0.3, 0.3, 0.5, 'woodDark', 0, 0, -0.2, {parent: sails, seg: 8, rot: [Math.PI / 2, 0, 0]});

  // ── гора товаров «Вице-короля» (падают сверху по одному)
  const items = []; const it = (x, y, z) => { const g = new THREE.Group(); g.userData.y0 = y; g.position.set(GP[0] + x, y, GP[2] + z); scene.add(g); items.push(g); return g; };
  { const g = it(-2.2, 0, 0); box(2.0, 0.16, 1.6, 'wood', 0, 0.08, 0, {parent: g, r: 0.02});
    for (const [x, z, y] of [[-0.5, -0.35, 0.55], [0.5, -0.35, 0.55], [0, 0.4, 0.55], [0, -0.1, 1.25]]) add(blob(0.5, 3 + x + z, 0.12, 1.4, 1.0, 1.1, 0.8), 'sack', x, y, z, {parent: g}); }
  const barrel = (g, x, y, z, role, s = 1, lay = false) => { const b = new THREE.Group(); b.position.set(x, y, z); g.add(b); if (lay) b.rotation.z = Math.PI / 2;
    const bp = [[0, -0.55], [0.36, -0.55], [0.44, -0.2], [0.46, 0], [0.44, 0.2], [0.36, 0.55], [0, 0.55]].map(([a, c]) => new THREE.Vector2(a * s, c * s));
    add(new THREE.LatheGeometry(bp, 12), role, 0, 0, 0, {parent: b}); for (const yy of [-0.36, 0.36]) { const tr = new THREE.TorusGeometry(0.43 * s, 0.025 * s, 4, 14); tr.rotateX(Math.PI / 2); add(tr, 'hoop', 0, yy * s, 0, {parent: b, cast: false}); } };
  { const g = it(0, 0, -0.8); barrel(g, -0.6, 0.48, 0, 'wine', 1, true); barrel(g, 0.6, 0.48, 0, 'wine', 1, true); for (const s of [-1, 1]) box(0.12, 0.16, 1.2, 'woodDark', s * 0.95, 0.08, 0, {parent: g, r: 0.01}); }
  { const g = it(0.4, 0, 0.9); for (const x of [-1.0, 0, 1.0]) barrel(g, x, 0.56, 0, 'beer'); barrel(g, -0.5, 1.68, 0, 'beer'); }
  { const g = it(2.3, 0, -0.6); for (const x of [-0.35, 0.4]) { cyl(0.34, 0.3, 0.6, 'wood', x, 0.3, 0, {parent: g, seg: 12}); cyl(0.3, 0.3, 0.06, 'butter', x, 0.62, 0, {parent: g, seg: 12}); } }
  { const g = it(2.4, 0, 0.9); for (let k = 0; k < 5; k++) { const c = cyl(0.36, 0.36, 0.26, 'edam', (k % 2) * 0.08, 0.14 + k * 0.27, 0, {parent: g, seg: 12}); } for (const [x, z] of [[0.75, 0.15], [0.2, 0.75]]) add(new THREE.SphereGeometry(0.28, 10, 8), 'edam', x, 0.27, z, {parent: g}); }
  { const g = it(0.5, 0, 2.6); box(2.2, 0.35, 1.3, 'wood', 0, 0.45, 0, {parent: g, r: 0.03}); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.12, 0.6, 0.12, 'woodDark', sx * 1.0, 0.3, sz * 0.55, {parent: g, r: 0.01});
    box(0.14, 1.1, 1.35, 'woodDark', -1.12, 0.75, 0, {parent: g, r: 0.02}); box(1.7, 0.12, 1.2, 'blanket', 0.2, 0.68, 0, {parent: g, r: 0.03}); box(0.4, 0.16, 0.9, 'white', -0.8, 0.72, 0, {parent: g, r: 0.06}); }
  { const g = it(-0.1, 2.24, 0.9); const cp = [[0, 0], [0.22, 0.02], [0.08, 0.1], [0.06, 0.4], [0.12, 0.5], [0.3, 0.75], [0.32, 1.0], [0.28, 1.0], [0.26, 0.78], [0, 0.6]].map(([x, y]) => new THREE.Vector2(x, y));
    add(new THREE.LatheGeometry(cp, 16), 'silver', 0, 0, 0, {parent: g, mat: {...DS, metal: 0.3, rough: 0.35}}); }

  // ── бумажки-расписки из таверны
  const pM = new THREE.MeshStandardMaterial({color: '#f7f1e1', side: THREE.DoubleSide, roughness: 0.9}); const papers = [];
  for (let i = 0; i < 20; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.56), pM); m.castShadow = false; scene.add(m); papers.push(m); }
  // ── линия цены над каналом
  const GX0 = -18.5, GX1 = -0.5, GZ = -1.2;
  const gpts = []; for (let i = 0; i <= 60; i++) { const u = i / 60; let y;
    if (u < 0.8) y = 3 + 9 * (Math.exp(4.2 * u / 0.8) - 1) / (Math.exp(4.2) - 1) + 0.25 * Math.sin(u * 40) * u; else y = lerp(12, 3.4, sm((u - 0.8) / 0.2 * 1.2));
    gpts.push(new THREE.Vector3(lerp(GX0, GX1, u), y, GZ)); }
  const gcurve = new THREE.CatmullRomCurve3(gpts, false, 'catmullrom', 0.3);
  const gGeo = new THREE.TubeGeometry(gcurve, 240, 0.16, 6), gTotal = gGeo.index.count;
  const gLen = gcurve.getLengths(600), arcAt = (u) => gLen[Math.round(Math.min(1, Math.max(0, u)) * 600)] / gLen[600];
  const gLine = add(gGeo, 'price', 0, 0, 0, {cast: false, mat: {emissive: 1, ei: 0.35}}); gLine.renderOrder = 6;
  const gBase = add(new THREE.CylinderGeometry(0.05, 0.05, GX1 - GX0, 5), 'dark', (GX0 + GX1) / 2, 2.9, GZ, {cast: false, rot: [0, 0, Math.PI / 2]});
  const gTip = add(new THREE.SphereGeometry(0.4, 12, 8), 'price', 0, 0, 0, {cast: false, mat: {emissive: 1, ei: 0.5}});

  const clouds = [cloud(sky, -30, 30, -80, 2.6, 61), cloud(sky, 6, 34, -86, 3, 62), cloud(sky, 36, 30, -74, 2.2, 63), cloud(sky, -56, 28, -70, 2.4, 64)];

  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.25 + 0.06 * i); });
    sails.rotation.z = -t * 0.5;
    sign.rotation.x = 0.06 * Math.sin(t * 1.3);
    // весы
    const tilt = q.tilt ?? 0, ang = tilt; beam.rotation.z = ang;
    const ends = [-1, 1].map((s) => new THREE.Vector3(s * BL * Math.cos(ang), PIV + s * BL * Math.sin(ang), SC[2]));
    [panL, panR].forEach((pn, k) => { const e = ends[k]; pn.position.set(SC[0] + e.x, e.y - ROPE, SC[2] - 0.0);
      pn.userData.ropes.forEach((m) => { const a = m.userData.a, b = new THREE.Vector3(Math.cos(a) * 1.08, 0.1, Math.sin(a) * 1.08), top = new THREE.Vector3(0, ROPE, 0), mid = b.clone().add(top).multiplyScalar(0.5);
        m.position.copy(mid); const dir = top.clone().sub(b); m.scale.set(1, dir.length(), 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()); }); });
    const hs = q.hs ?? 1, kh = sm(hs); mini.position.y = 0.16 + 12 * (1 - kh) * (1 - kh); mini.visible = hs > 0.001;
    // товары
    const gd = q.goods ?? 7; items.forEach((g, i) => { const k = Math.min(1, Math.max(0, gd - i)); const e = 1 - (1 - k) * (1 - k); g.position.y = g.userData.y0 + 16 * (1 - e); g.visible = k > 0.001; });
    // цветок
    const vir = sm(q.vir ?? 1); hM.color.copy(cRed).lerp(cCream, vir); hfl.scale.set(1, Math.max(0.001, vir), 1); hfl2.scale.set(0.99, Math.max(0.001, vir * 0.9), 0.99); hfl.visible = hfl2.visible = vir > 0.002;
    hero.rotation.z = 0.03 * Math.sin(t * 1.1); hero.rotation.x = 0.02 * Math.sin(t * 0.9 + 1);
    // снег на грядке: выдвигается снизу
    const sn = sm(q.snow ?? 0); snowB.position.y = BT - 0.16 + 0.3 * sn;
    // бумажки
    const pap = q.pap ?? 0;
    papers.forEach((m, i) => { const u = ((t * 0.32 + i / papers.length) % 1 + 1) % 1, ph = hash3(i, 4, 4) * 6.28;
      const r = 0.4 + u * 4.5, a = ph + u * 5;
      m.position.set(6.2 + Math.cos(a) * r * 0.8, 1.1 + u * 7.5 + 0.4 * Math.sin(u * 9 + ph), HZ + 0.5 + u * 4.5 + Math.sin(a) * r * 0.3);
      m.rotation.set(u * 6 + ph, u * 4 + i, u * 3); m.scale.setScalar(Math.max(0.001, Math.min(1, u * 8) * Math.min(1, pap * 1.6)));
      m.visible = pap > 0.02 && u < 0.97; });
    tavLamp.scale.setScalar(1);
    // линия цены
    const gr = q.gr ?? 0; const ga = arcAt(gr), n = Math.floor(gTotal * ga / 3) * 3; gGeo.setDrawRange(0, n); gLine.visible = gr > 0.005; gBase.visible = gr > 0.005;
    gBase.scale.set(1, Math.max(0.001, sm(gr * 8)), 1);
    const tp = gcurve.getPointAt(ga); gTip.position.copy(tp); gTip.visible = gr > 0.005; gTip.scale.setScalar(Math.max(0.001, sm(gr * 10)));
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
