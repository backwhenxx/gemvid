// @ts-nocheck
// Мир «Подземный Сиэтл» (17.12, «ШТА?!»): 1 ед. = 1 м, срез z=0 («аквариум»). Улица идёт вглубь (вдоль −z), x∈[−6,6];
// по бокам старые тротуары |x|∈[6.6,9], дома |x|∈[9,17] (первый квартал z 0..−12 вскрыт разрезом). Слева (x < −24) — залив Эллиотт:
// уровень прилива меняется, в разрезе видна вода. В левом доме у среза — унитаз, труба от него идёт под землёй к выпуску в заливе.
// Фазы: деревянный город (wood) → пожар (fire, burn) → кирпичные дома (brick) → подпорные стены (wall) → засыпка улицы (fill)
// → лестницы с тротуара (lad) → тротуар накрыт плитой со стеклянными призмами (cover, prism, purple) → закрыто (dark) → экскурсии (tour).
// q: t, tide (уровень моря, м), flow (−1 вода уходит в залив … +1 идёт обратно), jet (фонтан из унитаза 0..1), fire, burn, brick, wall,
//    fill, lad, cover, prism, purple, dark, tour, now (башня Смит 0..1)
import * as THREE from 'three';
import {makeKit, cutFace, hills, rnd, sm, lerp, hash3, vnoise} from '../kit';

export const NEAR = 0.4;
const RH = 3.6, TOPY = 3.85, XB = -24.3;          // засыпка, верх новой улицы, стенка набережной
const TX = -15.2, TZ = -0.75;                      // унитаз
export function S(x, z) {
  if (x > XB) return 0;
  return -1.9 - Math.min(5.5, (XB - x) * 0.22) + 0.3 * (vnoise(x * 0.1, 1, z * 0.1) - 0.5);
}
const LV = [null, -1.2, -3.4, -6, -40];
const LAYERS = ['sawdust', 'mud', 'sand', 'clay'];
const bound = (k, x) => { const s = S(x, 0); if (k === 0) return s; return Math.min(s, LV[k] + 0.12 * Math.sin(x * 0.6 + k * 2)); };
const COL = {sawdust: '#c9a46c', mud: '#6f6357', sand: '#b89c70', clay: '#8f93a6', plank: '#b98d5f', plankD: '#8a6544', woodBurnt: '#3a322d',
  brickA: '#b4553f', brickB: '#a24a38', brickC: '#c06a4c', cornice: '#e8dcc4', fillA: '#8d6b4c', cobble: '#8c8478', wallS: '#a9a39a',
  slab: '#9e978c', prism: '#e8f2f4', prismP: '#a98ad8', beam: '#fff1c8', porcelain: '#f4f1ea', fire: '#f0742a', fireY: '#ffcf4a',
  smoke: '#8f8984', ash: '#4a423c', lampU: '#ffcf7a', drop: '#8fd0f2', pipeG: '#7fa6bf', hull: '#3d4450', paddle: '#a8352c',
  smith: '#f1ece2', rain: '#f6f8fb', rainS: '#c8d2e0', ivy: '#5e8f58'};
export const T = {
  toilet: [TX, 0.75, TZ], pipe: [-20.5, -1.05, 0.3], tide: [-28, -0.4, -0.3], outlet: [XB - 0.3, -1.05, 0.3], fire: [-13, 6.5, -4],
  wall: [6.3, 2.2, 0], fill: [0, 1.6, 0], ladder: [-7.4, 2.4, -4], door: [-9.05, 1.6, -5.5], prism: [-7.8, 3.95, -2.5], under: [-7.8, 1.6, -6],
  smith: [26, 46, -80], street: [0, 3.9, -6], bay: [-34, 0, -12], sidewalk: [-7.8, 0.25, -3],
};
export const CAMS = {
  room: {pos: [-11.8, 2.0, 5.5], look: [TX, 0.8, -1], fov: 42},
  room2: {pos: [-12.6, 1.5, 4.2], look: [TX, 0.7, -1], fov: 42},
  pipe: {pos: [-19.6, 2.6, 24], look: [-19.6, -0.4, -1], fov: 44},
  pipe2: {pos: [-17.6, 1.8, 13], look: [-17.8, -0.1, -1], fov: 44},
  bay: {pos: [-24, 2.2, 24], look: [-21.5, -0.3, -3], fov: 44},
  fire: {pos: [-4, 15, 46], look: [-4, 4.5, -8], fov: 44},
  street: {pos: [0, 5.2, 30], look: [0, 2.6, -2], fov: 42},
  street2: {pos: [-3, 4.6, 22], look: [-3.5, 2.2, -2], fov: 42},
  gap: {pos: [-7.4, 3.0, 9.5], look: [-7.8, 1.5, -6], fov: 42},
  top: {pos: [-3.2, 6.4, 6], look: [-7.8, 3.9, -5], fov: 42},
  top2: {pos: [-5.2, 5.6, 3.6], look: [-7.8, 3.6, -6], fov: 42},
  under: {pos: [-7.8, 1.7, 7], look: [-7.8, 1.5, -20], fov: 44},
  under2: {pos: [-7.7, 1.6, 2.2], look: [-7.8, 1.4, -24], fov: 46},
  sky: {pos: [4, 9, 34], look: [12, 14, -40], fov: 44},
  cover: {pos: [-8, 5.5, 20], look: [-9, 2.4, -3], fov: 42},
};
export const ORBITS = {
  hook: {c: [TX, 1.0, TZ], r: [7.5, 4.4], h: [2.4, 0.9], a: [-42, 28], fov: 42},
  mid: {c: [-7.8, 2.0, -1], r: [20, 12], h: [7, 2.6], a: [-25, 32], fov: 42},
  fin: {c: [TX, 1.0, TZ], r: [5, 7.5], h: [1.4, 2.4], a: [36, -42], fov: 42},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 140; scene.fog.far = 460; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -45; c.right = 45; c.top = 45; c.bottom = -45; c.far = 260; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, COL);
  const {add, box, cyl, blob, cloud, smoke, M, tree} = K;
  const DS = THREE.DoubleSide;

  // ── разрез земли (слои: опилки-засыпка, ил, песок, глина) + камни в срезе
  cutFace(K, LAYERS, bound, -140, 140, [], 0, 0.25);
  { const r = rnd(5); for (let i = 0; i < 26; i++) { const x = lerp(-60, 60, r()), y = lerp(-9, -3.8, r()); if (x < XB && y > S(x, 0) - 0.4) continue;
    add(blob(0.18 + r() * 0.25, i, 0.25, 1.3, 1.3, 0.8, 0.5), 'stone', x, y, 0.03, {cast: false, rot: [0, 0, r() * 3]}); } }
  // поверхность: город (дорога — грязь), дно залива
  { const xs = [], zs = []; for (let x = -140; x <= 140 + 1e-6; x += 1) xs.push(x); for (let z = 0; z >= -220 - 1e-6; z -= z > -40 ? 0.5 : 2) zs.push(z);
    const P = [], C = [], I = [], c = new THREE.Color(), dirt = new THREE.Color('#8c7a62'), mud = new THREE.Color('#6a5442'), sea = new THREE.Color('#6b6a5c');
    for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) { const x = xs[i], z = zs[j]; P.push(x, S(x, z), z);
      c.copy(x < XB ? sea : Math.abs(x) < 6.6 ? mud : dirt).lerp(new THREE.Color('#9b8a70'), 0.25 * vnoise(x * 0.3, 2, z * 0.3)); C.push(c.r, c.g, c.b); }
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + 1, cc = a + xs.length, d = cc + 1; I.push(a, b, cc, b, d, cc); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1}); const me = new THREE.Mesh(g, m); me.receiveShadow = true; scene.add(me); }

  // ── залив: верх воды и вода в разрезе (z=−0.3, за срезом земли), стенка набережной на сваях, причал, пароход
  const wM = K.M('water', {water: 1, opacity: 0.8, smooth: true});
  const wTop = (() => { const g = new THREE.PlaneGeometry(400, 320); g.rotateX(-Math.PI / 2); g.translate(XB - 200, 0, -160.3); const m = new THREE.Mesh(g, wM); m.renderOrder = 5; scene.add(m); return m; })();
  const wFrontM = K.M('water', {water: 1, opacity: 0.55, smooth: true}).clone(); wFrontM.side = DS;
  const wFront = (() => { const g = new THREE.PlaneGeometry(400, 1); g.translate(XB - 200, 0.5, 0); const m = new THREE.Mesh(g, wFrontM); m.position.set(0, -9, -0.3); m.renderOrder = 6; scene.add(m); return m; })();
  box(0.5, 3.2, 80, 'plankD', XB + 0.05, -1.25, -40.08, {r: 0.03});
  for (let z = -1; z > -80; z -= 2.2) cyl(0.16, 0.16, 4.4, 'plankD', XB - 0.35, -1.9, z, {seg: 6});
  // отметки прилива на сваях
  for (let z = -3.2; z > -30; z -= 4.4) box(0.06, 0.9, 0.36, 'ivy', XB - 0.52, -0.2, z, {r: 0.01, cast: false});
  // причал вдаль
  { const dz = -26; box(16, 0.25, 5, 'plank', XB - 8.5, 0.55, dz, {r: 0.03}); for (let x = XB - 1.5; x > XB - 16.5; x -= 2.5) for (const z of [dz - 2.2, dz + 2.2]) cyl(0.15, 0.15, 6, 'plankD', x, -2.5, z, {seg: 6});
    box(5, 2.6, 3.6, 'plank', XB - 12, 1.98, dz, {r: 0.04}); box(5.4, 0.2, 4, 'roof', XB - 12, 3.35, dz, {r: 0.03}); }
  // колёсный пароход (качается на приливе)
  const boat = new THREE.Group(); boat.position.set(-42, 0, -13); scene.add(boat);
  { box(14, 1.4, 4.2, 'hull', 0, -0.2, 0, {parent: boat, r: 0.2}); box(13, 0.2, 4.6, 'plank', 0, 0.6, 0, {parent: boat, r: 0.03});
    box(8, 1.6, 3.4, 'wall', -0.5, 1.5, 0, {parent: boat, r: 0.04}); box(8.6, 0.18, 3.9, 'roof', -0.5, 2.4, 0, {parent: boat, r: 0.03});
    box(3, 1.2, 2.4, 'wall', 0.8, 3.1, 0, {parent: boat, r: 0.04}); cyl(0.32, 0.36, 4.2, 'dark', -2.4, 4.4, 0, {parent: boat, seg: 10});
    cyl(1.6, 1.6, 0.9, 'paddle', -7.6, 0.6, 0, {parent: boat, rot: [Math.PI / 2, 0, 0], seg: 12});
    for (let k = 0; k < 6; k++) box(0.5, 0.3, 0.06, 'glass', -3.5 + k * 1.1, 1.6, 1.72, {parent: boat, cast: false, mat: {emissive: 1, win: 1, ei: 0.7}}); }
  const boatSmoke = smoke(-44.4, 6.6, -13, 6, 0.9);

  // ── дома: shell (вскрытые у среза) и сплошные с окнами на улицу
  const woodG = new THREE.Group(), brickG = new THREE.Group(); scene.add(woodG, brickG);
  const woodMs = [], WINW = [], WINB = [], DOORB = [];
  const burnable = (role) => { const m = K.M(role).clone(); m.userData.c0 = m.color.clone(); woodMs.push(m); return m; };
  const plankM = burnable('plank'), plankDM = burnable('plankD'), roofWM = burnable('roof');
  // side: −1 — дом слева от улицы (фасад на +x), +1 — справа (фасад на −x)
  const building = (kind, side, x0, x1, z0, z1, fl, fh, seed, cut) => {
    const P = kind === 'wood' ? woodG : brickG, r = rnd(seed), wallR = kind === 'wood' ? null : ['brickA', 'brickB', 'brickC'][seed % 3];
    const mt = (o = {}) => Object.assign({parent: P, r: 0.02}, kind === 'wood' ? {material: o.dark ? plankDM : plankM} : {}, o);
    const H = fl * fh + 0.15, W = x1 - x0, D = z0 - z1, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, fx = side < 0 ? x1 : x0;
    if (cut) {
      const t = 0.35;
      box(t, H, D, wallR || 'plank', side < 0 ? x1 - t / 2 : x0 + t / 2, H / 2, cz, mt());          // фасад
      box(t, H, D, wallR || 'plank', side < 0 ? x0 + t / 2 : x1 - t / 2, H / 2, cz, mt());                                     // наружная стена
      box(W, H, t, wallR || 'plank', cx, H / 2, z1 + t / 2, mt());                                                              // задняя стена
      for (let f = 0; f < fl; f++) box(W - 2 * t - 0.04, 0.16, D - t - 0.04, kind === 'wood' ? 'plankD' : 'plankD', cx, f * fh + 0.08, cz - t / 2, mt({dark: true}));
      box(W + 0.2, 0.22, D + 0.2, kind === 'wood' ? 'roof' : 'cornice', cx, H + 0.11, cz, mt(kind === 'wood' ? {material: roofWM} : {}));
      // внутренние задние стены — светлее (обои)
      box(W - 2 * t - 0.1, H - 0.4, 0.06, kind === 'wood' ? 'wall' : 'wall', cx, H / 2, z1 + t + 0.04, Object.assign(mt(), kind === 'wood' ? {material: K.M('wall')} : {}));
    } else {
      box(W, H, D, wallR || 'plank', cx, H / 2, cz, mt());
      box(W + 0.2, 0.22, D + 0.2, kind === 'wood' ? 'roof' : 'cornice', cx, H + 0.11, cz, mt(kind === 'wood' ? {material: roofWM} : {}));
    }
    if (kind === 'wood') { const fh2 = 1.2; box(0.2, fh2, D, 'plank', fx + side * -0.0 + (side < 0 ? -0.1 : 0.1), H + fh2 / 2, cz, mt()); }   // ложный фасад
    else for (let f = 1; f < fl; f++) box(0.12, 0.14, D, 'cornice', fx + (side < 0 ? 0.06 : -0.06), f * fh + 0.1, cz, {parent: P, r: 0.02});
    // окна и двери на фасаде
    const nw = Math.max(2, Math.floor(D / 2.2)), ox = fx + (side < 0 ? 0.05 : -0.05);
    for (let f = 0; f < fl; f++) for (let k = 0; k < nw; k++) { const z = z0 - (k + 0.5) * D / nw, y = f * fh + (f === 0 ? 1.35 : fh * 0.55);
      if (f === 0 && k % 2 === 0) { (kind === 'wood' ? WINW : DOORB).push([ox, 1.25, z, 1.1, 2.3, kind]); continue; }
      (kind === 'wood' ? WINW : WINB).push([ox, y, z, 0.9, f === 0 ? 1.6 : 1.5, kind]); }
    return H;
  };
  // первый квартал (вскрыт) + кварталы вдаль + соседние улицы
  building('wood', -1, -17, -9, 0, -12, 2, 3.2, 1, true); building('wood', 1, 9, 17, 0, -12, 2, 3.2, 2, true);
  building('brick', -1, -17, -9, 0, -12, 3, 3.7, 3, true); building('brick', 1, 9, 17, 0, -12, 3, 3.7, 4, true);
  { const r = rnd(12); for (const side of [-1, 1]) for (let z = -12.5, i = 0; z > -96; i++) { const D = 8 + Math.floor(r() * 3) * 2, x0 = side < 0 ? -17 : 9, x1 = side < 0 ? -9 : 17;
      building('wood', side, x0, x1, z, z - D, 1 + (r() < 0.6 ? 1 : 0), 3.2, 20 + i, false); building('brick', side, x0, x1, z, z - D, 3 + (r() < 0.3 ? 1 : 0), 3.7, 40 + i + (side > 0 ? 1 : 0), false); z -= D + 0.6; } }
  { const r = rnd(31); for (let i = 0; i < 40; i++) { const x = (r() < 0.5 ? -1 : 1) * lerp(23, 70, r()), z = lerp(-18, -110, r()); if (x < XB + 4 && x > -30) continue; if (x < -30) continue;
      const w = 7 + r() * 5, d = 7 + r() * 5; building('wood', 1, x, x + w, z, z - d, 2, 3.2, 60 + i, false); building('brick', 1, x, x + w, z, z - d, 3 + Math.floor(r() * 3), 3.7, 80 + i, false); } }
  // набережная улица слева от домов: настил и рельсы
  box(6.5, 0.2, 120, 'plank', -20.6, 0.1, -60, {r: 0.02, cast: false});
  for (const x of [-21.6, -20.2]) box(0.1, 0.12, 120, 'metal', x, 0.26, -60, {r: 0.01, cast: false});
  // старые деревянные тротуары и дорога (до подъёма)
  const oldWalk = [];
  for (const s of [-1, 1]) oldWalk.push(box(2.4, 0.18, 96, 'plank', s * 7.8, 0.09, -48, {r: 0.02, cast: false}));
  // окна — InstancedMesh (дерево и кирпич отдельно, кирпич светит изнутри)
  const winWM = K.M('glass', {emissive: 1, win: 1, ei: 0.6}), winBM = K.M('glass', {emissive: 1, win: 1, ei: 0.75}), doorM = K.M('door');
  const inst = (L, geo, mat, parent) => { const im = new THREE.InstancedMesh(geo, mat, L.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    L.forEach((w, i) => { s.set(0.08, w[4], w[3]); p.set(w[0], w[1], w[2]); m4.compose(p, q, s); im.setMatrixAt(i, m4); }); im.frustumCulled = false; im.castShadow = false; parent.add(im); return im; };
  const unit = new THREE.BoxGeometry(1, 1, 1);
  inst(WINW, unit, winWM, woodG); inst(WINB, unit, winBM, brickG); inst(DOORB, unit, doorM, brickG);
  // унитаз (высокий бачок на стене, цепочка) — в левом доме у среза, стоит на полу (0.16)
  const toilet = new THREE.Group(); toilet.position.set(TX, 0.17, TZ); scene.add(toilet);
  { const pts = [[0, 0], [0.13, 0], [0.11, 0.12], [0.1, 0.24], [0.2, 0.32], [0.26, 0.42], [0.24, 0.44], [0.17, 0.36], [0.06, 0.3], [0, 0.3]].map((p) => new THREE.Vector2(p[0], p[1]));
    add(new THREE.LatheGeometry(pts, 14), 'porcelain', 0, 0, 0, {parent: toilet, mat: {smooth: true, rough: 0.35}});
    const seat = add(new THREE.TorusGeometry(0.2, 0.035, 6, 16), 'wood', 0, 0.465, 0, {parent: toilet}); seat.rotation.x = Math.PI / 2;
    box(0.5, 0.32, 0.22, 'wood', -0.9, 2.05, 0, {parent: toilet, r: 0.03, rot: [0, Math.PI / 2, 0]});
    pipeLocal(K, toilet, [[-0.86, 1.9, 0], [-0.86, 0.6, 0], [-0.2, 0.36, 0]], 0.035, 'metal');
    cyl(0.006, 0.006, 0.7, 'metal', -0.7, 1.55, 0.08, {parent: toilet, seg: 4}); add(new THREE.SphereGeometry(0.035, 8, 6), 'porcelain', -0.7, 1.18, 0.08, {parent: toilet}); }
  // перегородка уборной
  box(0.08, 2.4, 2.2, 'plank', TX + 1.1, 1.36, TZ - 0.6, {r: 0.01, parent: woodG, material: plankM});
  // лужа у унитаза
  const puddleM = K.M('drop', {water: 1, opacity: 0.7, smooth: true}).clone();
  const puddle = add(new THREE.CircleGeometry(1, 20), 'drop', TX, 0.19, TZ, {material: puddleM, cast: false, rot: [-Math.PI / 2, 0, 0]}); puddle.renderOrder = 7;
  // труба: от унитаза под пол, к срезу, вниз и к выпуску в заливе (перед срезом, полупрозрачная)
  const pM = K.M('pipeG', {smooth: true}).clone(); pM.transparent = true; pM.opacity = 0.7; pM.depthWrite = false;
  const pipeC = K.pipeCurve([[TX, 0.1, TZ], [TX, -0.3, TZ], [TX, -0.3, 0.32], [TX, -1.05, 0.32], [XB - 0.6, -1.05, 0.32]], 0.3);
  { const m = new THREE.Mesh(new THREE.TubeGeometry(pipeC, 120, 0.22, 10), pM); m.renderOrder = 8; scene.add(m); }
  { const g = new THREE.TorusGeometry(0.19, 0.04, 6, 14); for (const x of [-17.5, -20.5, -23]) add(g, 'metal', x, -1.05, 0.32, {cast: false, rot: [0, Math.PI / 2, 0]}); }
  const dG = new THREE.IcosahedronGeometry(0.085, 0), beads = []; for (let i = 0; i < 70; i++) { const m = add(dG, 'drop', 0, 0, 0, {cast: false, mat: {emissive: 1, ei: 0.25}}); m.renderOrder = 9; beads.push(m); }
  const jets = []; for (let i = 0; i < 46; i++) { const m = add(new THREE.IcosahedronGeometry(0.035 + 0.025 * hash3(i, 2, 3), 0), 'drop', 0, 0, 0, {cast: false, mat: {emissive: 1, ei: 0.3}}); jets.push(m); }

  // ── пожар: языки пламени по деревянным домам, тёмный дым, пепелище
  const fireMs = ['fire', 'fireY'].map((c) => { const m = K.M(c, {emissive: 1, ei: 1.4}).clone(); m.transparent = true; m.opacity = 0.85; m.depthWrite = false; return m; });
  const flames = []; { const r = rnd(77); for (let i = 0; i < 120; i++) { const side = r() < 0.5 ? -1 : 1, x = side * lerp(9.5, 16.5, r()), z = lerp(-0.5, -60, r()), h = r() < 0.2 ? 0.4 : 6.6 + r() * 0.8;
    const m = add(new THREE.ConeGeometry(0.5, 1.6, 5), 'fire', x, h, z, {material: fireMs[i % 3 === 0 ? 1 : 0], cast: false, recv: false}); m.renderOrder = 7; m.userData = {y: h, s: 0.8 + r() * 1.2, ph: r() * 6, d: -z / 60}; flames.push(m); } }
  const smokes = [[-13, 7, -5], [13, 7, -8], [-12, 7, -25], [13, 7, -32], [-14, 7, -50], [12, 7, -55]].map(([x, y, z]) => smoke(x, y, z, 7, 2.4));
  const ash = new THREE.Group(); scene.add(ash);
  { const r = rnd(88); for (let i = 0; i < 70; i++) { const side = r() < 0.5 ? -1 : 1; add(blob(0.5 + r() * 0.8, i, 0.3, 1.3, 1.4, 0.35, 1.2), 'ash', side * lerp(9.5, 16.5, r()), 0.12, lerp(-0.8, -90, r()), {parent: ash, cast: false, rot: [0, r() * 3, 0]}); } }

  // ── подъём улицы: подпорные стены, засыпка, мостовая
  const walls = []; for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * 6.3, 0, 0); scene.add(g);
    box(0.6, TOPY, 96, 'wallS', 0, TOPY / 2, -48, {parent: g, r: 0.03}); walls.push(g);
  }
  const fillG = new THREE.Group(); scene.add(fillG);
  box(12, 1, 96, 'fillA', 0, 0.5, -48, {parent: fillG, r: 0.01});
  for (const [y, c] of [[0.22, 'sawdust'], [0.5, 'mud'], [0.78, 'sand']]) box(11.96, 0.05, 0.06, c, 0, y, 0.02, {parent: fillG, cast: false, r: 0.005});
  const cob = box(12, 0.25, 96, 'cobble', 0, 0, -48, {r: 0.01});
  // фонари новой улицы
  const lampsSt = []; for (const s of [-1, 1]) for (let z = -3; z > -90; z -= 9) { const g = new THREE.Group(); g.position.set(s * 5.6, TOPY, z); scene.add(g);
    cyl(0.07, 0.09, 3.6, 'dark', 0, 1.8, 0, {parent: g, seg: 6}); add(new THREE.SphereGeometry(0.2, 10, 8), 'lamp', 0, 3.7, 0, {parent: g, cast: false, mat: {emissive: 1, ei: 0.8}}); lampsSt.push(g); }
  // лестницы с улицы вниз к старым входам
  const ladders = []; for (const s of [-1, 1]) for (const z of [-4, -17, -31]) { const g = new THREE.Group(); g.position.set(s * 8.2, 0.18, z); scene.add(g);
    const dx = s * -1.5, dy = TOPY - 0.18, L = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
    for (const w of [-0.28, 0.28]) { const m = box(L + 0.3, 0.07, 0.07, 'plankD', dx / 2, dy / 2, w, {parent: g, r: 0.01}); m.rotation.z = ang; }
    for (let k = 1; k < 12; k++) box(0.06, 0.06, 0.56, 'plank', dx * k / 12, dy * k / 12, 0, {parent: g, r: 0.01});
    ladders.push(g); }
  // плита над старым тротуаром со стеклянными призмами (растёт от дальнего конца к срезу), лучи света вниз
  const PR = [], covers = [];
  for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * 7.8, 0, -96); scene.add(g);
    box(2.4, 0.25, 96, 'slab', 0, TOPY - 0.125, 48, {parent: g, r: 0.01});
    for (let z = 0.4; z < 96; z += 0.42) for (const x of [-0.6, 0, 0.6]) PR.push([g, x, TOPY + 0.015, z]);
    covers.push(g); }
  const prM = K.M('prism', {emissive: 1, ei: 0.35}).clone(); const cPr = new THREE.Color('#e8f2f4'), cPu = new THREE.Color('#9d7ad6');
  const prisms = covers.map((g) => { const L = PR.filter((p) => p[0] === g), im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.32, 0.06, 0.32), prM, L.length), m4 = new THREE.Matrix4();
    L.forEach((p, i) => { m4.makeTranslation(p[1], p[2], p[3]); im.setMatrixAt(i, m4); }); im.frustumCulled = false; g.add(im); return im; });
  const beamM = new THREE.MeshBasicMaterial({color: '#fff3d0', transparent: true, opacity: 0, depthWrite: false, side: DS, fog: false}); const beams = [];
  for (const s of [-1, 1]) for (let z = -1.5; z > -40; z -= 3) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.02, 1.0), beamM); m.position.set(s * 7.8, 0.2, z); m.userData.noLine = true; m.renderOrder = 10; scene.add(m); beams.push(m); }
  // лампы подземелья (у старых входов) и фонари экскурсий
  const lampUM = K.M('lampU', {emissive: 1, ei: 1}).clone(), tourM = K.M('lamp', {emissive: 1, ei: 1}).clone();
  for (const s of [-1, 1]) for (let z = -2.5; z > -60; z -= 5) { add(new THREE.SphereGeometry(0.13, 8, 6), 'lampU', s * 8.85, 2.7, z, {material: lampUM, cast: false}); }
  const tourG = new THREE.Group(); scene.add(tourG);
  for (const s of [-1, 1]) for (let z = -1.2; z > -40; z -= 3.4) { cyl(0.01, 0.01, 0.5, 'dark', s * 7.8, 2.95, z, {parent: tourG, seg: 4}); add(new THREE.SphereGeometry(0.16, 10, 8), 'lamp', s * 7.8, 2.65, z, {parent: tourG, material: tourM, cast: false}); }
  // старые вывески и бочки на старом тротуаре
  { const r = rnd(64); for (const s of [-1, 1]) for (let z = -6, i = 0; z > -60; z -= 7, i++) { box(0.08, 0.5, 1.8, ['shutter', 'red', 'jarA'][i % 3], s * 8.88, 2.75, z, {cast: false}); cyl(0.26, 0.26, 0.7, 'barrel', s * 8.4, 0.55, z + 1.6, {seg: 10}); } }

  // ── фон: холмы Сиэтла с домиками, Рейнир, башня Смит, облака
  const hf = (x, z) => 4 + 16 * sm((-z - 100) / 60) * (0.7 + 0.3 * Math.sin(x * 0.03 + 1)) + 2 * vnoise(x * 0.06, 2, z * 0.06);
  hills(K, 'hillMid', -96, -190, hf, 3);
  { const r = rnd(19); for (let i = 0; i < 70; i++) { const x = lerp(-20, 120, r()), z = lerp(-104, -170, r()), y = hf(x, z); box(4, 3 + r() * 2, 4, ['wall', 'brickA', 'plank'][i % 3], x, y + 1.2, z, {r: 0.05, cast: false}); }
    for (let i = 0; i < 40; i++) { const x = lerp(-10, 120, r()), z = lerp(-100, -180, r()); K.fir(x, hf(x, z) - 0.3, z, 2.2 + r()); } }
  { const g = new THREE.ConeGeometry(150, 72, 9, 3); add(g, 'hillFar', 120, -6, -380, {cast: false, recv: false}); const s = new THREE.ConeGeometry(62, 30, 9, 1); add(s, 'snow', 120, 51, -380, {cast: false, recv: false}); }
  const smith = new THREE.Group(); smith.position.set(26, 0, -84); scene.add(smith);
  { box(10, 12, 10, 'smith', 0, 6, 0, {parent: smith, r: 0.05}); box(7, 40, 7, 'smith', 0, 32, 0, {parent: smith, r: 0.04});
    add(new THREE.ConeGeometry(5.2, 9, 4), 'smith', 0, 56.5, 0, {parent: smith, rot: [0, Math.PI / 4, 0]}); cyl(0.12, 0.12, 3, 'metal', 0, 62, 0, {parent: smith, seg: 6});
    for (let y = 14; y < 51; y += 2.4) for (const x of [-2.2, 0, 2.2]) box(1.1, 1.3, 0.1, 'glassDark', x, y, 3.55, {parent: smith, cast: false, r: 0.01}); }
  const clouds = [cloud(sky, -60, 70, -200, 7, 1), cloud(sky, 20, 80, -230, 8, 2), cloud(sky, 90, 66, -210, 6, 3), cloud(sky, -120, 74, -190, 6, 4)];

  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.4 + 0.1 * i); });
    // прилив
    const tide = q.tide ?? -1.3;
    wTop.position.y = tide; wFront.scale.y = tide + 9; wFront.position.y = -9;
    boat.position.y = tide - 0.1; boat.rotation.z = 0.02 * Math.sin(t * 0.9); boatSmoke(t, 1);
    // вода в трубе: бусины по кривой; flow<0 — к заливу, flow>0 — к унитазу
    const fl = q.flow ?? 0;
    beads.forEach((m, i) => { let u = (((i / beads.length) + t * 0.09 * (fl < 0 ? 1 : -1)) % 1 + 1) % 1; const p = pipeC.getPointAt(u);
      m.position.copy(p); m.visible = Math.abs(fl) > 0.05 && (fl < 0 ? hash3(i, 3, 1) < 0.55 + 0.45 * Math.abs(fl) : (p.y < tide || hash3(i, 1, 1) < fl)); });
    // фонтан
    const jet = q.jet ?? 0;
    jets.forEach((m, i) => { const ph = hash3(i, 7, 2), u = ((t * 0.85 + ph) % 1 + 1) % 1, a = ph * 40, sp = 0.18 + 0.45 * hash3(i, 4, 4), hj = 1.6 + 1.1 * hash3(i, 9, 1);
      const y = 0.62 + jet * hj * 4 * u * (1 - u), rr = sp * u * 2.2 * jet;
      m.position.set(TX + Math.cos(a) * rr, toilet.position.y + y, TZ + Math.sin(a) * rr);
      m.visible = jet > 0.05 && i < 46 * Math.min(1, jet * 1.3); });
    puddle.scale.setScalar(Math.max(0.001, 0.2 + 0.4 * sm(jet))); puddle.visible = jet > 0.05; puddleM.opacity = 0.65 * Math.min(1, jet * 2);
    // пожар
    const fire = q.fire ?? 0, burn = sm(q.burn ?? 0);
    flames.forEach((m, i) => { const u = m.userData, k = sm(fire * 1.8 - u.d * 0.8) * (1 - sm((burn - 0.5) * 2.2)); const f = 0.75 + 0.25 * Math.sin(t * 9 + u.ph) + 0.1 * Math.sin(t * 23 + i);
      m.scale.set(u.s * k, u.s * k * f * 1.4, u.s * k); m.position.y = u.y * (1 - 0.8 * burn) + 0.6 * u.s * k; m.visible = k > 0.03; });
    smokes.forEach((f) => f(t, Math.min(1, fire * 1.5) * (1 - sm((burn - 0.6) * 2.5))));
    woodMs.forEach((m) => m.color.copy(m.userData.c0).lerp(new THREE.Color('#3a322d'), sm(fire * 1.4 - 0.3) * 0.85));
    woodG.scale.y = Math.max(0.001, 1 - 0.97 * burn); woodG.visible = burn < 0.995;
    const brick = sm(q.brick ?? 0); brickG.scale.y = Math.max(0.001, brick); brickG.visible = brick > 0.005;
    ash.visible = burn > 0.05 && brick < 0.98; ash.scale.set(1, Math.max(0.001, sm(burn) * (1 - brick)), 1);
    // стены, засыпка, мостовая, фонари
    const wl = sm(q.wall ?? 0); walls.forEach((g) => { g.scale.y = Math.max(0.001, wl); g.visible = wl > 0.005; });
    const fi = sm(q.fill ?? 0); fillG.scale.y = Math.max(0.001, fi * RH); fillG.visible = fi > 0.005;
    cob.position.y = fi * RH + 0.125 + 0.005; cob.visible = fi > 0.02;
    lampsSt.forEach((g) => { const k = sm((fi - 0.9) / 0.1); g.scale.set(1, Math.max(0.001, k), 1); g.visible = k > 0.01; });
    oldWalk.forEach((m) => { m.visible = true; });
    // лестницы
    const ld = sm(q.lad ?? 0); ladders.forEach((g, i) => { const k = sm(ld * 1.6 - (i % 3) * 0.25); g.scale.set(1, Math.max(0.001, k), 1); g.visible = k > 0.01; });
    // плита с призмами: растёт от z=−96 к срезу
    const cv = sm(q.cover ?? 0); covers.forEach((g) => { g.scale.z = Math.max(0.001, cv); g.visible = cv > 0.003; });
    const pu = sm(q.purple ?? 0), pr = sm(q.prism ?? 0); prM.color.copy(cPr).lerp(cPu, pu); prM.emissive.copy(prM.color); prM.emissiveIntensity = 0.15 + 0.45 * pr;
    const dark = sm(q.dark ?? 0), tour = sm(q.tour ?? 0);
    beamM.opacity = 0.55 * pr * (cv > 0.99 ? 1 : 0) * (1 - 0.3 * dark); beamM.color.set('#fff3d0').lerp(new THREE.Color('#d9c8f5'), pu);
    beams.forEach((m) => { m.visible = beamM.opacity > 0.005; });
    lampUM.emissiveIntensity = 1.1 * (1 - dark) * brick; lampUM.color.set(COL.lampU).multiplyScalar(lerp(1, 0.35, dark));
    tourG.visible = tour > 0.02; tourM.emissiveIntensity = 1.4 * tour;
    const nw = sm(q.now ?? 0); smith.scale.y = Math.max(0.001, nw); smith.visible = nw > 0.005;
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}

// труба в локальных координатах группы
function pipeLocal(K, parent, pts, r, role) { const c = K.pipeCurve(pts, 0.12); return K.add(new THREE.TubeGeometry(c, 30, r, 6), role, 0, 0, 0, {parent}); }
