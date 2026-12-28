// @ts-nocheck
// Мир «Мотор в разрезе» (28.12) — первый в «Сплаве 2» и ОБРАЗЕЦ для новых миров: наша летняя природа + точный главный предмет.
// Верстак во дворе, на нём одноцилиндровый мотор высотой 7 ед. (мир крупный: деревья и дом за ним — в том же масштабе, ×11).
// q: cy (номер цикла, 1 цикл = впуск, сжатие, вспышка, выпуск), open 0..1 (долька отъезжает — открывается разрез), melt 0..1 (поршень «поплыл» — воображаемое),
//    heat 0..1 (накал поршня), path 0..1 (тепло бежит поршень → кольца → стенка → рёбра), wind 0..1, oil 0..1, film 0..1 (холодный слой газа у металла),
//    jars 0..4 (сколько банок бензина «сгорело впустую»), jarOn 0..1, pan 0..1 (сковорода с каплей), ringOut 0..1 (кольца приподняты и подсвечены)
import * as THREE from 'three';
import {makeKit, hills, house, rnd, sm, lerp, vnoise} from '../kit';
import {makeHero} from '../hero';

export const LOOK = 2, NEAR = 1, FAR = 900, FOG = [110, 520], SHADOW = 15, SUNAT = [0, -1, 0], SKYR = 800;
const BY = -3.45, L = 2.6, CR = 0.8, CY = -1.1; // верх верстака, шатун, радиус и центр коленвала
export const T = {
  piston: [0.45, 1.9, 0.45], crown: [0.5, 2.55, 0.4], ring: [0.97, 2.3, 0.02], fin: [1.7, 1.55, 0.02], fire: [0.2, 2.95, 0.3], plug: [0.1, 5.0, 0], film: [0.55, 2.75, 0.3], wall: [1.1, 0.9, 0.02],
  jet: [0.35, -0.2, 0.3], pan: [15, -2.4, 3.2], drop: [15, -2.35, 3.2], jar1: [-4.9, -1.6, 4.6], jar4: [3.2, -1.6, 5.2],
};
export const ORBITS = {hook: {c: [0, 0.7, 0], r: [16.5, 18], h: [0.5, 4.0], a: [-28, 46], fov: 40}};
export const CAMS = {
  h0: {pos: [10, 6, 15.5], look: [0.2, 1.4, 0], fov: 38}, h1: {pos: [12.5, 5.2, 19], look: [0.2, 0.8, 0], fov: 38},
  o0: {pos: [13.5, 4.6, 19], look: [0.3, 0.8, 0], fov: 38}, o1: {pos: [11, 4.4, 16], look: [0.3, 1.0, 0], fov: 38},
  p0: {pos: [6.4, 4.3, 7.4], look: [0.25, 1.75, 0], fov: 40}, p1: {pos: [5.6, 4.0, 6.6], look: [0.25, 2.05, 0], fov: 40},
  f0: {pos: [5.0, 3.7, 5.9], look: [0.3, 2.55, 0], fov: 38}, f1: {pos: [4.2, 3.3, 5.0], look: [0.35, 2.6, 0], fov: 38},
  r0: {pos: [5.4, 3.0, 5.2], look: [0.7, 2.0, 0], fov: 40}, r1: {pos: [7.2, 3.4, 7.4], look: [0.9, 1.6, 0], fov: 40},
  w0: {pos: [13, 3.6, 14.5], look: [0.5, 1.1, 0], fov: 38}, w1: {pos: [15.5, 5, 16], look: [0.3, 0.7, 0], fov: 38},
  c0: {pos: [7.2, 0.6, 9.6], look: [0.3, 0.2, 0], fov: 42}, c1: {pos: [6.2, 0.2, 8.4], look: [0.3, 0.5, 0], fov: 42},
  s0: {pos: [19.5, 1.6, 12.5], look: [15, -2.5, 3], fov: 40}, s1: {pos: [17.6, -0.3, 9.4], look: [15, -2.4, 3.1], fov: 40},
  j0: {pos: [6.5, 4.4, 28], look: [-0.7, 0.1, 1], fov: 42}, j1: {pos: [3.6, 3.6, 26], look: [-0.75, 0.0, 1], fov: 42},
  e0: {pos: [9, 4.6, 21], look: [0.2, 0.8, 0], fov: 38}, e1: {pos: [10, 6, 15.5], look: [0.2, 1.4, 0], fov: 38},
  cover: {pos: [9.5, 4.8, 14.5], look: [0.3, 1.5, 0], fov: 38},
};

export function build(scene, sky) {
  const K = makeKit(scene, {far1: '#a9c2cc', far2: '#86ad8c', field: '#d9bd62', hay: '#e2bd58'}), {cloud, add: kadd, blob} = K, H = makeHero(scene), {M} = H;
  // ── двор и даль (природа наша, гранёная). Масштаб ×11: земля на 11 ниже верстака
  const GY = BY - 11, G = (x, z) => GY + 5 * sm((-z - 70) / 120) * vnoise(x * 0.012, 2, z * 0.012);
  { const g = new THREE.PlaneGeometry(900, 700, 70, 56); g.rotateX(-Math.PI / 2); g.translate(0, 0, -230); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, G(p.getX(i), p.getZ(i)) + 1.2 * vnoise(p.getX(i) * 0.05, 1, p.getZ(i) * 0.05)); g.computeVertexNormals(); kadd(g, 'grass', 0, 0, 0, {cast: false}); }
  const far = new THREE.Group(); scene.add(far); far.position.y = GY; far.scale.setScalar(11);
  const S = {add: (g, r, x, y, z, o) => kadd(g, r, x, y, z, {...o, parent: far})};
  hills(S, 'far2', -22, -38, (x, z) => 0.2 + 5.2 * sm((-z - 22) / 10) * (0.5 + 0.5 * Math.sin(x * 0.17 + 1.3)), 2.2); hills(S, 'far1', -38, -58, (x, z) => 1 + 9 * sm((-z - 38) / 12) * (0.5 + 0.5 * Math.sin(x * 0.09 + 4)), 3);
  { const n0 = scene.children.length, r = rnd(5); for (const [x, z, s] of [[-7.5, -9, 1], [-10.5, -13, 1.2], [8.2, -10, 1.05], [12, -15, 1.3], [4.6, -17, 1.1], [-15, -18, 1.3], [17, -20, 1.4], [-4.2, -19, 1.1]]) K.tree(x, 0, z, 1.9 * s, 1.0 * s, 10 + x); for (const [x, z] of [[10, -8], [-12.5, -9], [14.5, -11], [-18, -14]]) K.fir(x, 0, z, 1.3 + r() * 0.5);
    scene.children.slice(n0).forEach((c) => far.add(c)); }
  { const h = new THREE.Group(); far.add(h); h.position.set(-3.4, 0, -13.5); h.rotation.y = 0.35; house(K, 0, -2.4, 2.4, {parent: h}); }
  for (let i = 0; i < 26; i++) S.add(K.rbox(0.12, 0.9, 0.06, 0.02), 'white', -13 + i * 1.05, 0.45, -6.6, {}); for (const y of [0.3, 0.65]) S.add(K.rbox(27, 0.09, 0.05, 0.02), 'white', 0, y, -6.66, {});
  for (const [x, z] of [[6, -11.5], [9.4, -12.6], [2.8, -12.8]]) S.add(new THREE.CylinderGeometry(0.62, 0.62, 0.9, 14), 'hay', x, 0.62, z, {rot: [Math.PI / 2, 0, 0.3]});
  const clouds = [cloud(sky, -150, 150, -520, 20, 51), cloud(sky, 130, 190, -560, 24, 52), cloud(sky, 260, 120, -500, 16, 53), cloud(sky, -300, 110, -480, 17, 54), cloud(sky, 20, 105, -600, 14, 55)];

  // ── верстак: доски с фаской, тиски, инструмент, банка с болтами
  const B = H.grp(); for (let i = 0; i < 6; i++) H.bbox(46, 0.7, 2.95, 'wood', B, 4, BY - 0.36, -6.5 + i * 3.0, {b: 0.07}); H.bbox(46, 1.6, 0.6, 'woodDark', B, 4, BY - 1.5, 9.4); for (const x of [-17, 25]) H.bbox(1.6, 11, 1.6, 'woodDark', B, x, BY - 6, 8);
  { const w = H.grp(scene, 5.6, BY + 0.12, 9.0); w.rotation.set(-Math.PI / 2, 0, 1.15); const s = new THREE.Shape(); s.moveTo(-0.2, 0); s.lineTo(-0.28, 4.6); s.absarc(0, 5.2, 0.62, -2.2, 0.75, true); s.lineTo(0.2, 5.0); s.lineTo(-0.02, 5.3); s.lineTo(0.35, 4.8); s.lineTo(0.28, 4.6); s.lineTo(0.2, 0); s.absarc(0, -0.4, 0.55, 1.2, Math.PI - 1.2, true); H.plate(s, 0.12, 'chrome', w, 0, 0, 0, {b: 0.05}); }
  { const j = H.grp(scene, -7.6, BY, -2.6); H.turned([[0, 0.02], [1.0, 0.02], [1.05, 0.1], [1.05, 2.0], [0.85, 2.25], [0.85, 2.45]], 'glass', j); H.turned([[0, 2.75], [0.9, 2.75], [0.95, 2.7], [0.95, 2.4]], 'red', j); const r = rnd(9), l = []; for (let i = 0; i < 70; i++) { const a = r() * 6.28, q = 0.85 * Math.sqrt(r()); l.push([Math.cos(a) * q, 0.18 + r() * 1.25, Math.sin(a) * q, r() * 3]); } H.bolts(l, 0.16, 'brass', j); }
  { const c = H.grp(scene, 6.4, BY, -4.2); H.turned([[0, 0.02], [1.15, 0.02], [1.2, 0.1], [1.2, 1.7], [0.35, 2.7], [0.22, 2.9], [0.22, 3.0]], 'green', c); H.hose([[0, 2.9, 0], [-0.1, 3.7, 0], [-0.8, 4.3, 0], [-1.7, 4.6, 0]], 0.09, 'steel', c); H.ring(0.62, 0.08, 'steel', c, 1.35, 1.2, 0, 'z'); }

  { const r = rnd(21), l = []; for (let i = 0; i < 9; i++) l.push([-3.6 + r() * 6.5, BY + 0.16, 7.2 + r() * 2.2, r() * 3]); H.bolts(l, 0.24, 'steel', scene); } // болты на досках — низ кадра не пустой
  { const s = H.grp(scene, -4.6, BY + 0.3, 8.6); s.rotation.y = 0.75; H.rod(0.28, 2.4, 'red', s, -1.6, 0, 0, 'x'); H.rod(0.1, 3.2, 'chrome', s, 1.2, 0, 0, 'x'); }
  // ── мотор
  const E = H.grp();
  const fins = (r0, r1, y0, y1, n) => { const o = [], d = (y1 - y0) / n; for (let i = 0; i < n; i++) { const y = y0 + i * d; o.push([r0, y], [r0, y + d * 0.3], [r1, y + d * 0.37], [r1, y + d * 0.63], [r0, y + d * 0.7]); } o.push([r0, y1]); return o; };
  const cyl = H.qcut([[1.0, 3], [1.0, 0], ...fins(1.17, 1.78, 0, 3, 9)], 'alu', 'cut', E);
  const head = H.qcut([[0.16, 4.25], [0.16, 3.42], [0.55, 3.38], [0.98, 3.02], ...fins(1.2, 1.78, 3.02, 4.0, 3), [1.05, 4.25]], 'alu', 'cut2', E);
  const cas = H.qcut([[1.02, -0.02], [1.02, -0.16], [1.5, -0.34], [1.78, -0.8], [1.86, -1.4], [1.72, -2.1], [1.3, -2.62], [0, -2.75], [0, -2.95], [1.4, -2.82], [1.92, -2.2], [2.06, -1.4], [1.97, -0.7], [1.75, -0.16], [1.75, -0.02]], 'iron', 'cut', E);
  const plugs = [cyl.plug, head.plug, cas.plug];
  H.bolts([[-1.35, 4.05, 0.5], [-1.35, 4.05, -0.7], [0.4, 4.05, -1.4], [-0.5, 4.05, 1.35]], 0.13, 'steel', E);
  H.turned([[0, BY], [2.7, BY], [2.75, BY + 0.05], [2.75, BY + 0.2], [2.6, BY + 0.28], [1.75, BY + 0.28], [1.4, -2.78], [0, -2.94]], 'red', E); // подставка
  const sp = H.grp(E, 0, 3.3, 0); H.turned([[0, 0], [0.05, 0], [0.05, 0.12], [0.15, 0.14], [0.15, 0.95], [0.27, 0.98], [0.27, 1.2], [0.17, 1.24], [0.17, 1.3]], 'steel', sp); H.turned([[0.14, 1.25], [0.14, 1.42], [0.11, 1.46], [0.13, 1.52], [0.1, 1.56], [0.12, 1.62], [0.09, 1.9], [0, 1.9]], 'ceramic', sp); H.rod(0.06, 0.18, 'brass', sp, 0, 1.97, 0); H.hose([[0, 2.0, 0], [0, 2.5, 0], [-0.7, 2.9, -0.4], [-2.2, 1.9, -1.4], [-2.9, -1.2, -2.2]], 0.075, 'rubber', sp);
  const valves = [[0.56, 0.14], [0.14, 0.56]].map(([x, z]) => { const g = H.grp(E, x, 3.12, z); H.turned([[0, 0], [0.3, 0], [0.31, 0.05], [0.1, 0.17], [0.05, 0.3], [0.05, 1.75], [0, 1.75]], 'chrome', g); H.turned([[0.05, 1.6], [0.21, 1.62], [0.21, 1.7], [0, 1.72]], 'brass', g); H.rod(0.1, 0.55, 'steel', E, x, 3.75, z); return {g, s: H.spring(5, 0.16, 1, 0.028, 'steel', E, x, 3.98, z)}; });
  H.hose([[-1.0, 3.55, -0.6], [-1.9, 3.7, -0.9], [-2.6, 3.0, -1.2], [-2.9, 1.4, -1.5]], 0.3, 'chrome', E); H.ring(0.36, 0.09, 'steel', E, -1.25, 3.58, -0.68, 'x');
  { const m = H.rod(0.62, 2.9, 'chrome', E, -3.0, 0.0, -1.55); m.rotation.z = 0.06; }
  // поршень
  const pm = M.steel.clone(); pm.color.set('#d5dce2'); const pis = H.grp(E), pb = H.grp(pis); H.turned([[0, 0.6], [0.9, 0.6], [0.975, 0.56], [0.975, 0.5], [0.93, 0.5], [0.93, 0.43], [0.975, 0.43], [0.975, 0.34], [0.93, 0.34], [0.93, 0.27], [0.975, 0.27], [0.975, 0.18], [0.93, 0.18], [0.93, 0.1], [0.975, 0.1], [0.975, -0.42], [0.84, -0.42], [0.84, 0.05], [0, 0.08]], pm, pb);
  const rm = M.black.clone(), rings = [0.465, 0.305, 0.14].map((y) => H.ring(0.955, 0.036, rm, pb, 0, y, 0, 'y', {seg: 96})); H.rod(0.12, 1.1, 'steel', pis, 0, 0, 0, 'z');
  const drips = Array.from({length: 9}, (_, i) => H.add(new THREE.SphereGeometry(0.075, 14, 10), pm, E, 0, 0, 0));
  const rodG = H.grp(E); H.plate([[-0.17, 0.1], [-0.11, L - 0.2], [0.11, L - 0.2], [0.17, 0.1]], 0.16, 'alu', rodG, 0, 0, -0.08, {b: 0.03}); H.ring(0.27, 0.1, 'alu', rodG, 0, 0, 0, 'z').scale.z = 1.35; H.ring(0.18, 0.075, 'alu', rodG, 0, L, 0, 'z').scale.z = 1.35;
  const cr = H.grp(E, 0, CY, 0), web = new THREE.Shape(); web.moveTo(-0.3, 0.8); web.absarc(0, 0.8, 0.3, Math.PI, 0, true); web.lineTo(0.4, 0); web.absarc(0, -0.12, 1.0, -0.15, Math.PI + 0.15, true); web.lineTo(-0.3, 0.8);
  for (const z of [-0.52, 0.3]) H.plate(web, 0.2, 'iron', cr, 0, 0, z, {b: 0.035}); H.rod(0.2, 0.7, 'chrome', cr, 0, 0.8, 0, 'z'); H.rod(0.24, 2.4, 'steel', cr, 0, 0, 1.6, 'z'); H.rod(0.24, 2.6, 'steel', cr, 0, 0, -1.7, 'z'); H.rod(0.34, 0.18, 'brass', cr, 0, 0, 2.1, 'z');
  { const f = H.grp(cr, 0, 0, -2.75); H.turned([[0.24, -0.1], [1.2, -0.1], [1.35, -0.26], [1.95, -0.26], [2.02, -0.2], [2.02, 0.2], [1.95, 0.26], [1.35, 0.26], [1.2, 0.1], [0.24, 0.1]], 'iron', f, 0, 0, 0, {seg: 96, rot: [Math.PI / 2, 0, 0]}); const g = new THREE.BoxGeometry(0.09, 0.1, 0.36), im = new THREE.InstancedMesh(g, M.steel, 72), d = new THREE.Object3D(); for (let i = 0; i < 72; i++) { const a = i / 72 * 6.283; d.position.set(Math.cos(a) * 2.05, Math.sin(a) * 2.05, 0); d.rotation.z = a; d.updateMatrix(); im.setMatrixAt(i, d.matrix); } im.castShadow = true; f.add(im); }

  const fire = H.fire(E), mix = H.flow([[1.6, 3.9, -0.4], [0.75, 3.5, 0.1], [0.5, 2.9, 0.4], [-0.1, 2.0, 0.4], [-0.5, 1.4, 0.2]], 34, 0.045, '#7fd0ff', E, {j: 0.32}), exh = H.flow([[-0.2, 1.6, 0.3], [0.1, 2.7, 0.5], [-0.9, 3.55, -0.5], [-1.9, 3.7, -0.9], [-2.6, 3.0, -1.2]], 24, 0.055, '#ff8a4a', E, {j: 0.2});
  // тепло: поршень → кольцо → стенка → ребро → воздух
  const heat = [0, 1, 2, 3].map((i) => { const y = 0.9 + i * 0.67; return H.flow([[0.2, y, 0.06], [0.9, y, 0.06], [1.12, y, 0.06], [1.75, y, 0.06], [2.7, y + 0.35, 0.1]], 9, 0.055, '#ff6a2a', E, {hot: 2.2}); });
  const wind = [0.3, 0.97, 1.64, 2.31, 3.0].map((y, i) => H.flow([[6.5, y, 5 - i * 0.2], [2.7, y, 2.1], [2.05, y + 0.02, -0.6], [0.6, y + 0.1, -2.6], [-5, y + 0.4, -4.5]], 9, 0.05, '#eaf6ff', E, {stretch: 9, op: 0.75}));
  const oil = H.flow([[0.5, -2.2, 0.55], [0.42, -0.8, 0.45], [0.35, 0.9, 0.35]], 12, 0.06, '#ffb52e', E); H.rod(0.07, 0.5, 'brass', E, 0.52, -2.42, 0.57);
  // холодный слой газа у металла
  const film = H.add(new THREE.CylinderGeometry(0.96, 0.96, 0.09, 64, 1, false), new THREE.MeshBasicMaterial({color: '#58c4ff', transparent: true, opacity: 0, depthWrite: false}), E); film.userData.noLine = true;
  // банки с бензином
  const jars = [[-3.8, 4.6], [-1.6, 5.4], [0.65, 5.7], [2.9, 5.3]].map(([x, z]) => { const g = H.grp(scene, x, BY, z); H.turned([[0, 0.02], [0.8, 0.02], [0.85, 0.08], [0.85, 1.9], [0.7, 2.1], [0.7, 2.3]], 'glass', g); H.turned([[0, 2.55], [0.76, 2.55], [0.8, 2.5], [0.8, 2.25]], 'white', g); const f = H.rod(0.78, 1.7, M.amber.clone(), g, 0, 0.92, 0, 'y', {seg: 48}); f.renderOrder = -1; return {g, f}; });
  const puff = [0, 1, 2].map((i) => H.vapor(scene, jars[i].g.position.x, BY + 2.5, jars[i].g.position.z, {s: 1.5, color: '#d9d2c8'}));
  // сковорода с каплей
  const pan = H.grp(scene, 15, BY, 3); H.turned([[0, 0.12], [2.0, 0.12], [2.2, 0.25], [2.6, 0.95], [2.72, 0.97], [2.72, 0.9], [2.3, 0.12], [2.1, 0], [0, 0]], 'black', pan); H.bbox(4.4, 0.24, 0.5, 'black', pan, 4.8, 0.9, 0); H.rod(0.27, 2.4, 'woodDark', pan, 7.2, 0.95, 0, 'x');
  const wd = H.add(new THREE.SphereGeometry(0.62, 40, 28), new THREE.MeshPhysicalMaterial({color: '#8fd4f2', roughness: 0.04, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.82}), pan); wd.scale.set(1, 0.62, 1); wd.castShadow = true; const stm = H.add(new THREE.CylinderGeometry(0.62, 0.66, 0.05, 40), new THREE.MeshBasicMaterial({color: '#cfeeff', transparent: true, opacity: 0.22, depthWrite: false}), pan, 0, 0.26, 0); const psm = H.vapor(scene, 15, BY + 1.1, 3, {s: 0.95, op: 0.4});

  const c1 = new THREE.Color(), hot = new THREE.Color('#ff5a18');
  const animate = (q) => {
    const t = q.t ?? 0, cy = q.cy ?? 0.55, c = ((cy % 1) + 1) % 1, th = cy * Math.PI * 4;
    const px = CR * Math.sin(th), py = CY + CR * Math.cos(th), pin = py + Math.sqrt(L * L - px * px); cr.rotation.z = -th; pis.position.y = pin; rodG.position.set(px, py, 0); rodG.rotation.z = Math.atan2(px, pin - py);
    const li = c < 0.25 ? Math.sin(Math.PI * sm(c / 0.25)) * 0.24 : 0, le = c > 0.75 ? Math.sin(Math.PI * sm((c - 0.75) / 0.25)) * 0.24 : 0; [li, le].forEach((d, i) => { valves[i].g.position.y = 3.12 - d; valves[i].s.scale.y = 0.72 - d; });
    const op = sm(q.open ?? 1); plugs.forEach((g) => { g.visible = op < 0.995; g.position.set(op * 5.5, op * 1.2, op * 5.5); }); E.traverse; // долька уезжает к зрителю и вбок
    const top = pin + 0.6, room = 3.05 - top, b = sm((c - 0.485) / 0.035) * (1 - sm((c - 0.56) / 0.2)); fire(t, b * op, top, room, 0.95);
    mix(t * 0.8, (c < 0.25 ? sm(c / 0.04) * (1 - sm((c - 0.2) / 0.05)) : 0) * op); exh(t * 0.9, (c > 0.77 ? sm((c - 0.77) / 0.04) * (1 - sm((c - 0.95) / 0.05)) : 0) * op);
    const ht = q.heat ?? 0, me = sm(q.melt ?? 0); pm.emissive.copy(hot); pm.emissiveIntensity = ht * 0.55 + me * 1.5; pb.scale.set(1 + 0.012 * me, 1 - 0.3 * me, 1 + 0.012 * me); pb.position.y = -0.12 * me;
    drips.forEach((e, i) => { const u = (t * 0.9 + i * 0.37) % 1, a = 0.15 + i * 0.16; e.visible = me > 0.35; e.position.set(Math.sin(a) * 0.93, pin - 0.45 - u * u * 2.6, Math.cos(a) * 0.93); e.scale.set(1, 1.5 + u, 1); });
    const ro = sm(q.ringOut ?? 0); rm.emissive.set('#ffb000'); rm.emissiveIntensity = ro * 0.9; rings.forEach((r) => r.scale.set(1 + 0.02 * ro, 1 + 0.02 * ro, 1 + 0.5 * ro));
    const pa = q.path ?? 0; heat.forEach((f, i) => f(t * 0.42 + i * 0.3, sm(pa * 1.6 - i * 0.15))); wind.forEach((f, i) => f(t * 0.5 + i * 0.23, q.wind ?? 0)); oil(t * 1.6, q.oil ?? 0);
    film.material.opacity = 0.62 * (q.film ?? 0); film.visible = (q.film ?? 0) > 0.01; film.position.y = top + 0.055;
    const jo = sm(q.jarOn ?? 0), jn = q.jars ?? 0; jars.forEach((j, i) => { j.g.visible = jo > 0.02; j.g.scale.setScalar(Math.max(0.01, sm(jo * 1.6 - i * 0.2))); const k = i < 3 ? 1 - sm(jn - i) : 1; j.f.scale.y = Math.max(0.02, k); j.f.position.y = 0.07 + 0.85 * k; j.f.visible = k > 0.03; }); puff.forEach((f, i) => f(t, jo * sm(jn - i) * (1 - sm(jn - i - 1.5))));
    const pn = (q.pan ?? 0) > 0; pan.visible = pn; psm(t, pn ? 0.6 : 0); if (pn) { wd.position.set(0.5 * Math.sin(t * 1.3), 0.72 + 0.035 * Math.sin(t * 7), 0.2 + 0.4 * Math.cos(t * 1.05)); const w = 0.05 * Math.sin(t * 9); wd.scale.set(1 + w, 0.62 - w * 0.6, 1 - w); stm.position.x = wd.position.x; stm.position.z = wd.position.z; }
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (1.6 + 0.4 * i); });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
