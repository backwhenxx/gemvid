// @ts-nocheck
// Мир «Озеро Пенёр, 1980» (14.12): мелкое озеро в Луизиане (срез по центру, z=0), посередине буровая на барже,
// под дном — песок, глина и соляной купол с шахтой (два горизонта: залы и целики), ствол шахты с клетью на острове слева,
// справа — канал из залива. Сюжет по q: drill — бур идёт вниз; leak — вода по скважине в шахту; hole — дыра растёт;
// mine — залы заполняются; vort — воронка на озере; L — уровень воды (0 полный … −17 пусто); c — провал дна (0..1);
// rig — буровую затягивает; bg — баржи уходят в воронку; pop — 9 барж всплывают; fall — водопад из канала;
// salty — вода стала солёной (оттенок); esc — клеть с шахтёрами едет вверх. Каркас — prud.ts/karst.ts.
import * as THREE from 'three';
import {makeKit, cutFace, hills, house, rnd, sm, lerp, hash3, vnoise} from '../kit';

const A = 18, B = 14, RC = 10, RV = 8.5;
const L1 = [-26, -21], L2 = [-37, -32];
const ROOMS = [-14.8, -7.4, 0, 7.4, 14.8].map((c) => [c - 2.5, c + 2.5]);
const SHAFT = [-23.4, -21.8];
const BOT = -48;
const r2 = (x, z) => (x / A) ** 2 + (z / B) ** 2;
const base = (x, z) => 0.9 + 3.0 * sm((-x - 20) / 6) + 1.4 * sm((-z - 18) / 10) + 0.12 * vnoise(x * 0.25, 1, z * 0.25) * sm((-z - 2) / 4);
const canal = (x, z) => (x > 12 ? -1.4 + 2.3 * sm((Math.abs(z + 7) - 1.6) / 1.2) : 9);
export function S(x, z, c = 0) {
  const q = r2(x, z);
  let y = base(x, z);
  if (q < 1) {
    const f = 1 - q;
    y = y - (y + 2.0) * f ** 0.45;
    if (c > 0) y -= c * (6.5 * f ** 0.2 + 8.5 * Math.max(0, 1 - Math.hypot(x, z) / RC) ** 1.8);
  }
  return Math.min(y, canal(x, z));
}
const dome = (x) => -16 - 32 * sm((Math.abs(x) - 24) / 12);
const bound = (k, x, c) => {
  const k0 = S(x, 0, c);
  const k1 = Math.min(k0, S(x, 0, 0) - 0.7);
  const k2 = Math.min(k1, -6 + 0.3 * Math.sin(x * 0.35));
  const k3 = Math.min(k2, Math.max(dome(x), -22 + 0.4 * Math.sin(x * 0.2 + 1)));
  const k4 = Math.min(k3, dome(x));
  return [k0, k1, k2, k3, k4, BOT][k];
};
const LAYERS = ['soil', 'clay', 'sand', 'rock', 'salt'];

export const T = {
  lake: [-7, 0.1, -9], rig: [0, 7, -1.6], mine: [-7.4, -23.5, -1], salt: [9, -13, 0.02], hole: [0, -18.5, 0.03],
  vortex: [0, -1.5, -3], barge: [-7, 0.6, -8], canal: [26, 0.1, -7], fall: [14.5, -2.5, -7], shaft: [-22.6, -12, 0.02],
  island: [-30, 4.5, -10], cage: [-22.6, -30, 0.05], floor: [0, -16.5, -0.5],
};
export const CAMS = {
  calm: {pos: [2, 7, 40], look: [0, -1, -6], fov: 40},
  rig: {pos: [7, 5, 19], look: [0, 3, -2], fov: 40},
  deep: {pos: [0, -8, 66], look: [0, -14, -2], fov: 40},
  mine: {pos: [-4, -22, 34], look: [-4, -27, -2], fov: 40},
  bore: {pos: [2, -11, 32], look: [0, -15, -1], fov: 40},
  vortex: {pos: [3, 16, 26], look: [0, -3, -4], fov: 40},
  barges: {pos: [-4, 13, 34], look: [0, -2, -6], fov: 40},
  empty: {pos: [6, 8, 44], look: [0, -7, -6], fov: 40},
  fall: {pos: [27, 3, 13], look: [14, -3.5, -7], fov: 40},
  shaft: {pos: [-17, -14, 42], look: [-21, -19, -2], fov: 40},
  pop: {pos: [2, 9, 40], look: [0, -1, -6], fov: 40},
  sink: {pos: [5, 5, 21], look: [0, -2.5, -2], fov: 40},
  depth: {pos: [3, 2.5, 26], look: [0, -1.5, -3], fov: 40},
  bore2: {pos: [-1, -13, 30], look: [0, -16, -1], fov: 40},
  barges2: {pos: [-2, 15, 30], look: [0, -3, -6], fov: 40},
  calm2: {pos: [0, 10, 52], look: [0, -4, -6], fov: 40},
  end: {pos: [3, 14, 30], look: [0, -2, -4], fov: 40},
  cover: {pos: [3, 11, 30], look: [0, -3.5, -3], fov: 40},
};
export const ORBITS = {
  hook: {c: [0, -2, -2], r: [36, 28], h: [18, 12], a: [-60, 12], fov: 42},
  mid: {c: [0, -1.5, -3], r: [36, 28], h: [17, 11], a: [38, -22], fov: 42},
  fin: {c: [0, -2, -2], r: [28, 36], h: [12, 18], a: [12, -60], fov: 42},
};

export function build(scene, sky) {
  const K = makeKit(scene, {grass: '#8fbf5a', soil: '#6f5640', clay: '#b9845c', sand: '#e8cf98', rock: '#9a8f86', salt: '#eae4dc', saltDark: '#cfc6ba',
    rust: '#b4563a', rustDark: '#7c3c2a', mud: '#7d6a50', steel: '#c9cdd2', yellow: '#e8b53a', leaf: '#5e9a52', leaf2: '#86b85e', leafDark: '#4f7f58'});
  const {add, box, cyl, blob, tree, fir, cloud} = K;
  cutFace(K, LAYERS, (k, x) => bound(k, x, 1), -45, 45, [
    ...[L1, L2].flatMap((L) => [{x0: SHAFT[0], x1: ROOMS[0][1], y0: L[0], y1: L[1]}, ...ROOMS.slice(1).map((r) => ({x0: r[0], x1: r[1], y0: L[0], y1: L[1]}))]),
    {x0: SHAFT[0], x1: SHAFT[1], y0: L2[0], y1: 12},
  ], 0, 0.2);

  // ── дно, которое проваливается: полосы слоёв на срезе между S(c) и S(1)
  const XS = []; for (let x = -A; x <= A + 1e-6; x += 0.2) XS.push(+x.toFixed(2));
  const strip = (role, z, o = {}) => {
    const P = new Float32Array(XS.length * 6), N = new Float32Array(XS.length * 6), I = [];
    for (let i = 0; i < XS.length; i++) { N[i * 6 + 2] = 1; N[i * 6 + 5] = 1; }
    for (let i = 0; i < XS.length - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(I);
    const m = o.material ? new THREE.Mesh(g, o.material) : add(g, role, 0, 0, 0, {cast: false, mat: {smooth: true}});
    if (o.material) scene.add(m);
    m.frustumCulled = false; if (o.ro !== undefined) m.renderOrder = o.ro;
    const set = (top, bot) => { XS.forEach((x, i) => { const t = top(x), b = bot(x); P.set([x, Math.max(t, b), z, x, b, z], i * 6); }); g.attributes.position.needsUpdate = true; };
    return {m, set};
  };
  const lay = LAYERS.map((r) => strip(r, 0.01));
  const S1 = XS.map((x) => S(x, 0, 1));
  const xi = (x) => Math.round((x + A) / 0.2);

  // ── земля: сетка с цветами вершин, пересчёт при провале
  const gnd = (() => {
    const xs = [], zs = [];
    for (let x = -45; x <= 45 + 1e-6; x += Math.abs(x) < 20 ? 0.4 : 1.0) xs.push(+x.toFixed(2));
    for (let z = 0; z >= -34 - 1e-6; z -= z > -16 ? 0.4 : 1.0) zs.push(+z.toFixed(2));
    const nx = xs.length, P = new Float32Array(nx * zs.length * 3), C = new Float32Array(P.length), I = [], XZ = [];
    for (let j = 0; j < zs.length; j++) for (let i = 0; i < nx; i++) {
      let x = xs[i], z = zs[j];
      if (j > 0 && i > 0 && i < nx - 1) { x += (hash3(i, j, 1) - 0.5) * 0.14; z += (hash3(i, j, 2) - 0.5) * 0.14; }
      XZ.push([x, z]);
    }
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(I);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1})); m.receiveShadow = true; scene.add(m);
    const cG = new THREE.Color('#8fbf5a'), cG2 = new THREE.Color('#a3c96a'), cM = new THREE.Color('#7d6a50'), cD = new THREE.Color('#b09272'), tmp = new THREE.Color();
    let last = -1;
    const set = (c) => {
      if (Math.abs(c - last) < 0.002) return; last = c;
      XZ.forEach(([x, z], i) => {
        const y = S(x, z, c), b0 = base(x, z); P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
        const wet = y < b0 - 0.35;
        if (!wet) tmp.copy(cG).lerp(cG2, hash3(Math.round(x * 2), Math.round(z * 2), 5) * 0.6);
        else tmp.copy(cM).lerp(cD, Math.min(1, Math.max(0, (S(x, z, 0) - y) / 8)));
        tmp.toArray(C, i * 3);
      });
      g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; g.computeVertexNormals();
    };
    set(0);
    return {set};
  })();
  hills(K, 'hillMid', -33.5, -70, (x, z) => base(x, -34) - 0.3 + 5 * sm((-z - 34) / 26) * (0.55 + 0.45 * Math.sin(x * 0.06 + 0.8)) + 0.8 * vnoise(x * 0.15, 0, z * 0.15), 3);
  hills(K, 'hillFar', -66, -160, (x, z) => 3 + 10 * sm((-z - 66) / 50) * (0.55 + 0.45 * Math.sin(x * 0.045 + 2.5)) + 1.6 * vnoise(x * 0.08, 3, z * 0.08), 5);

  // ── шахта: стенки залов за срезом, целики, лампы, самосвал, кучи соли, ствол с клетью
  for (const L of [L1, L2]) {
    const H = L[1] - L[0], cy = (L[0] + L[1]) / 2, x0 = SHAFT[0], x1 = ROOMS[4][1], W = x1 - x0;
    box(W, H + 0.4, 0.3, 'saltDark', (x0 + x1) / 2, cy, -6.2, {r: 0.02, cast: false});
    box(W, 0.3, 6.0, 'saltDark', (x0 + x1) / 2, L[0] - 0.15, -3.2, {r: 0.02, cast: false});
    box(W, 0.3, 6.0, 'salt', (x0 + x1) / 2, L[1] + 0.15, -3.2, {r: 0.02, cast: false});
    box(0.3, H, 6.0, 'salt', x1 + 0.15, cy, -3.2, {r: 0.02, cast: false});
    for (let i = 0; i < 4; i++) { const px0 = ROOMS[i][1], px1 = ROOMS[i + 1][0]; box(px1 - px0, H, 6.0, 'salt', (px0 + px1) / 2, cy, -3.1, {r: 0.02, cast: false}); }
    ROOMS.forEach((r, i) => {
      const lx = (r[0] + r[1]) / 2;
      add(new THREE.SphereGeometry(0.16, 10, 8), 'lamp', lx, L[1] - 0.5, -5.9, {cast: false, mat: {emissive: 1, ei: 1.4, smooth: true}});
      if ((i + (L === L1 ? 0 : 1)) % 2 === 0) add(blob(1.1, i * 7 + L[0], 0.22, 1.3, 1.5, 0.6, 1.1), 'salt', lx + 0.9, L[0] + 0.2, -4.2, {cast: false});
    });
  }
  { // самосвал на нижнем горизонте
    const g = new THREE.Group(); g.position.set(-7.4, L2[0], -3.4); scene.add(g);
    box(3.0, 0.9, 1.6, 'yellow', 0, 1.0, 0, {parent: g, r: 0.08}); box(1.0, 0.9, 1.5, 'yellow', 1.7, 1.25, 0, {parent: g, r: 0.08});
    box(0.8, 0.45, 1.52, 'glassDark', 1.75, 1.45, 0, {parent: g, r: 0.04});
    for (const [x, z] of [[-1, 0.8], [-1, -0.8], [1.5, 0.8], [1.5, -0.8]]) cyl(0.42, 0.42, 0.3, 'tyre', x, 0.42, z, {parent: g, rot: [Math.PI / 2, 0, 0], seg: 12});
    add(blob(0.9, 3, 0.2, 1.3, 1.3, 0.55, 0.8), 'salt', -0.3, 1.5, 0, {parent: g, cast: false});
  }
  // ствол: задняя стенка, рельсы клети, клеть
  { const sh = 1.5 - L2[0], sc = (1.5 + L2[0]) / 2, sx = (SHAFT[0] + SHAFT[1]) / 2;
    box(SHAFT[1] - SHAFT[0] + 0.6, sh, 0.3, 'saltDark', sx, sc, -2.3, {r: 0.02, cast: false});
    for (const s of [-1, 1]) { box(0.3, sh, 2.2, 'rock', sx + s * ((SHAFT[1] - SHAFT[0]) / 2 + 0.15), sc, -1.2, {r: 0.02, cast: false}); box(0.12, sh, 0.12, 'steel', sx + s * 0.55, sc, -1.4, {cast: false}); } }
  const cage = new THREE.Group(); scene.add(cage);
  box(1.2, 1.8, 1.4, 'yellow', 0, 0.9, 0, {parent: cage, r: 0.05}); box(0.9, 0.9, 0.05, 'glassDark', 0, 1.1, 0.72, {parent: cage, cast: false});
  add(new THREE.SphereGeometry(0.1, 8, 6), 'lamp', 0, 1.95, 0.4, {parent: cage, cast: false, mat: {emissive: 1, ei: 1.6, smooth: true}});
  const cable = box(0.05, 1, 0.05, 'dark', 0, 0, -0.6, {cast: false, r: 0.01});
  // копёр над стволом
  { const hx = (SHAFT[0] + SHAFT[1]) / 2, hz = -1.8, y0 = base(hx, hz);
    for (const [dx, dz] of [[-1.2, 1], [1.2, 1], [-1.2, -1], [1.2, -1]]) { const m = box(0.22, 8.4, 0.22, 'red', hx + dx * 0.55, y0 + 4.1, hz + dz * 0.5, {r: 0.03}); m.rotation.set(dz * -0.06, 0, dx * -0.06); }
    for (let k = 1; k < 4; k++) box(1.7 - k * 0.22, 0.14, 0.14, 'red', hx, y0 + k * 2, hz + 0.75 - k * 0.05, {r: 0.02});
    cyl(0.9, 0.9, 0.18, 'dark', hx, y0 + 8.4, hz, {rot: [Math.PI / 2, 0, 0], seg: 16}); cyl(0.2, 0.2, 0.3, 'steel', hx, y0 + 8.4, hz, {rot: [Math.PI / 2, 0, 0], seg: 10});
    box(3.2, 2.2, 2.6, 'wall', hx - 3.2, y0 + 1.1, hz - 2.2, {r: 0.05}); box(3.5, 0.2, 2.9, 'roof', hx - 3.2, y0 + 2.3, hz - 2.2, {r: 0.04});
    box(2.4, 1.6, 2.0, 'concrete', hx - 3.0, y0 + 0.8, hz - 6.0, {r: 0.05}); add(blob(1.4, 9, 0.2, 1.3, 1.4, 0.7, 1.2), 'salt', hx - 6.2, y0 + 0.4, hz - 3.6, {cast: false});
  }

  // ── вода: поверхность с воронкой (полярная сетка), профиль на срезе, вода в залах, поток по скважине
  const NR = 34, NA = 72, wP = new Float32Array((NR + 1) * (NA + 1) * 3), wC = new Float32Array(wP.length), wI = [];
  for (let i = 0; i < NR; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + 1, c = a + NA + 1, d = c + 1; wI.push(a, c, b, b, c, d); }
  const wG = new THREE.BufferGeometry(); wG.setAttribute('position', new THREE.BufferAttribute(wP, 3)); wG.setAttribute('color', new THREE.BufferAttribute(wC, 3)); wG.setIndex(wI);
  const wMat = new THREE.MeshStandardMaterial({vertexColors: true, transparent: true, opacity: 0.86, roughness: 0.3, depthWrite: false, side: THREE.DoubleSide});
  const wTop = new THREE.Mesh(wG, wMat); wTop.renderOrder = 6; wTop.frustumCulled = false; scene.add(wTop);
  const cW = new THREE.Color('#4a9fe0'), cS = new THREE.Color('#3aa7a0'), cF = new THREE.Color('#d8eef8'), cDp = new THREE.Color('#2a6fb0'), tw = new THREE.Color(), tb = new THREE.Color();
  const cutMat = new THREE.MeshBasicMaterial({color: '#3f95dd', transparent: true, opacity: 0.8, depthWrite: false});
  const wCut = strip(null, 0.03, {material: cutMat, ro: 7});
  const roomW = [L1, L2].map((L) => [[SHAFT[0], ROOMS[0][1]], ...ROOMS.slice(1)].map((r) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), cutMat); m.renderOrder = 7; m.userData = {r, L}; scene.add(m); return m; }));
  const trap = (material, z, ro) => { const P = new Float32Array(12), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const m = new THREE.Mesh(g, material); m.renderOrder = ro; m.frustumCulled = false; scene.add(m);
    const set = (yb, hb, yt, ht) => { P.set([-hb, yb, z, hb, yb, z, ht, yt, z, -ht, yt, z]); g.attributes.position.needsUpdate = true; }; return {m, set}; };
  const bore = trap(new THREE.MeshBasicMaterial({color: '#3a2f28'}), 0.025, 5);
  const stream = trap(new THREE.MeshBasicMaterial({color: '#5aaee8', transparent: true, opacity: 0.9, depthWrite: false}), 0.035, 8);
  const jet = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), stream.m.material); jet.renderOrder = 8; scene.add(jet);
  const foam = []; { const fg = new THREE.IcosahedronGeometry(0.22, 0), fm = new THREE.MeshBasicMaterial({color: '#eef7fc'}); for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(fg, fm); m.renderOrder = 9; scene.add(m); foam.push(m); } }
  const XSn = XS.length;

  // канал: вода в канале, водопад (лента), пена внизу, ручей по дну к воронке
  const chan = new THREE.Mesh(new THREE.PlaneGeometry(30, 3.6), new THREE.MeshStandardMaterial({color: '#4a9fe0', transparent: true, opacity: 0.86, roughness: 0.3, depthWrite: false}));
  chan.rotation.x = -Math.PI / 2; chan.position.set(30.8, -0.05, -7); chan.renderOrder = 6; scene.add(chan);
  const NF = 24, NW = 6, fP = new Float32Array((NF + 1) * (NW + 1) * 3), fC = new Float32Array(fP.length), fI = [];
  for (let i = 0; i < NF; i++) for (let j = 0; j < NW; j++) { const a = i * (NW + 1) + j, b = a + 1, c = a + NW + 1, d = c + 1; fI.push(a, c, b, b, c, d); }
  const fG = new THREE.BufferGeometry(); fG.setAttribute('position', new THREE.BufferAttribute(fP, 3)); fG.setAttribute('color', new THREE.BufferAttribute(fC, 3)); fG.setIndex(fI);
  const fall = new THREE.Mesh(fG, new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide})); fall.renderOrder = 8; fall.frustumCulled = false; scene.add(fall);
  const fallFoam = []; { const r = rnd(77); for (let i = 0; i < 10; i++) { const m = add(blob(0.5 + r() * 0.35, 80 + i, 0.25, 1.4, 1.2, 0.7, 1.0, 0), 'cloud', 0, 0, 0, {cast: false, recv: false}); m.userData.o = [r(), r()]; fallFoam.push(m); } }

  // ── буровая на барже
  const rig = new THREE.Group(); scene.add(rig);
  box(5.4, 0.9, 3.0, 'rust', 0, 0.15, 0, {parent: rig, r: 0.1}); box(5.5, 0.12, 3.1, 'rustDark', 0, 0.66, 0, {parent: rig, r: 0.03});
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const m = box(0.18, 11.2, 0.18, 'steel', dx * 0.62, 6.3, dz * 0.62, {parent: rig, r: 0.03}); m.rotation.set(dz * 0.07, 0, -dx * 0.07);
  }
  for (let k = 0; k < 6; k++) { const y = 1.6 + k * 1.75, w = 2.2 - k * 0.27;
    for (const s of [-1, 1]) { box(w, 0.13, 0.13, 'steel', 0, y, s * w / 2, {parent: rig, r: 0.02}); box(0.13, 0.13, w, 'steel', s * w / 2, y, 0, {parent: rig, r: 0.02}); } }
  box(0.9, 0.6, 0.9, 'red', 0, 12.0, 0, {parent: rig, r: 0.06});
  box(1.6, 1.3, 1.6, 'wall', -1.9, 1.35, -0.4, {parent: rig, r: 0.05}); box(1.8, 0.14, 1.8, 'red', -1.9, 2.07, -0.4, {parent: rig, r: 0.03});
  box(0.8, 0.5, 0.06, 'glass', -1.9, 1.5, 0.43, {parent: rig, cast: false, mat: {emissive: 1, win: 1, ei: 0.6}});
  cyl(0.35, 0.35, 1.4, 'yellow', 1.9, 1.2, 0.6, {parent: rig, rot: [Math.PI / 2, 0, 0], seg: 12});
  for (let i = 0; i < 6; i++) cyl(0.12, 0.12, 3.2, 'dark', 1.6 + (i % 3) * 0.26, 0.82 + Math.floor(i / 3) * 0.24, -0.6, {parent: rig, rot: [0, 0, Math.PI / 2], seg: 8});
  const pipe = cyl(0.13, 0.13, 1, 'steel', 0, 0, 0, {seg: 8, cast: false});

  // ── баржи (11) и буксир
  const BR = rnd(91), barges = [];
  for (let i = 0; i < 11; i++) {
    const g = new THREE.Group(); scene.add(g);
    box(2.8, 0.6, 1.15, i % 3 ? 'rust' : 'dark', 0, 0, 0, {parent: g, r: 0.08});
    if (i % 2) add(blob(0.7, i * 3, 0.2, 1.3, 1.5, 0.5, 0.65), i % 4 === 1 ? 'sand' : 'gravel', 0, 0.35, 0, {parent: g, cast: false});
    else for (let k = 0; k < 2; k++) box(1.0, 0.5, 0.9, ['red', 'shutter', 'yellow'][(i + k) % 3], -0.6 + k * 1.2, 0.55, 0, {parent: g, r: 0.03});
    const a = Math.PI * (1.08 + 0.84 * (i + 0.5) / 11) + (BR() - 0.5) * 0.15, rr = 0.5 + 0.32 * BR();
    const x0 = Math.cos(a) * A * rr, z0 = Math.min(-2.4, Math.sin(a) * B * rr);
    const pa = Math.PI * (1.1 + 0.8 * BR()), prr = 0.35 + 0.4 * BR();
    g.userData = {x0, z0, yaw: BR() * 3, px: Math.cos(pa) * A * prr, pz: Math.min(-2.6, Math.sin(pa) * B * prr), pyaw: BR() * 3};
    barges.push(g);
  }

  // ── остров Джефферсон: особняк, дубы; справа — причал, кипарисы; облака
  { const hg = new THREE.Group(); hg.position.y = base(-31, -11) - 0.1; scene.add(hg); house(K, -31, -14, -8.5, {parent: hg}); }
  for (const [x, z, h, s] of [[-25, -6, 2.6, 1.3], [-36, -6, 2.4, 1.2], [-27, -17, 2.8, 1.4], [-38, -16, 2.5, 1.3], [-33, -22, 2.9, 1.5], [-24, -24, 2.6, 1.3]]) tree(x, base(x, z) - 0.05, z, h, s, Math.round(x * z));
  for (const [x, z, s] of [[22, -12, 1.5], [26, -14, 1.7], [31, -11, 1.4], [20, -18, 1.8], [35, -16, 1.9], [12, -20, 1.7], [4, -21, 1.6], [-8, -20, 1.8], [-16, -18, 1.6], [24, -2.5, 1.3], [33, -2.8, 1.5]]) fir(x, base(x, z) - 0.05, z, s, false);
  { const dx = 24, dz = -9.6, y = base(dx, dz); box(4.5, 0.18, 1.6, 'wood', dx, 0.35, -9.0, {r: 0.03}); for (let k = 0; k < 4; k++) cyl(0.12, 0.12, 2.0, 'woodDark', dx - 2 + k * 1.3, -0.4, -8.3, {seg: 6});
    box(2.6, 1.8, 2.2, 'wall', dx + 3.5, y + 0.9, dz - 2.4, {r: 0.05}); box(2.9, 0.16, 2.5, 'roof', dx + 3.5, y + 1.86, dz - 2.4, {r: 0.04}); }
  const clouds = [cloud(sky, -12, 20, -40, 2.4, 61), cloud(sky, 10, 24, -55, 3.0, 62), cloud(sky, 22, 17, -36, 1.8, 63), cloud(sky, -28, 25, -70, 3.4, 64)];

  const surf = (x, z, Lw, v) => Lw - v * 5.2 * Math.max(0, 1 - Math.hypot(x, z) / RV) ** 2.2;
  const animate = (q) => {
    const t = q.t, c = q.c ?? 0, Lw = q.L ?? 0, v = q.vort ?? 0, salty = q.salty ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.25 + 0.06 * i); });
    gnd.set(c);
    const Sc = XS.map((x) => S(x, 0, c));
    const bnd = (k, i) => (k === 0 ? Sc[i] : bound(k, XS[i], c));
    lay.forEach((s, k) => { s.set((x) => bnd(k, xi(x)), (x) => Math.max(k === 4 ? S1[xi(x)] : bnd(k + 1, xi(x)), S1[xi(x)])); });

    // поверхность воды
    const floorY = S(0, 0, c), wet = Lw > floorY + 0.15;
    wTop.visible = wCut.m.visible = wet;
    if (wet) {
      tw.copy(cW).lerp(cS, salty);
      for (let i = 0; i <= NR; i++) for (let j = 0; j <= NA; j++) {
        const rho = (i / NR) ** 1.4, th = Math.PI + Math.PI * j / NA, x = Math.cos(th) * A * rho, z = Math.min(0, Math.sin(th) * B * rho), k = (i * (NA + 1) + j) * 3;
        const d = Math.hypot(x, z), y = surf(x, z, Lw, v);
        wP[k] = x; wP[k + 1] = y; wP[k + 2] = z;
        const sw = v * Math.max(0, 1 - d / 15) * (0.5 + 0.5 * Math.sin(Math.atan2(z, x) * 5 + Math.log(d + 0.6) * 7 + t * 5));
        tb.copy(tw).lerp(cDp, v * Math.max(0, 1 - d / RV) * 0.8).lerp(cF, sw * 0.55); tb.toArray(wC, k);
      }
      wG.attributes.position.needsUpdate = true; wG.attributes.color.needsUpdate = true; wG.computeVertexNormals();
      cutMat.color.set(salty > 0.5 ? '#35a09a' : '#3f95dd');
      wCut.set((x) => surf(x, 0, Lw, v), (x) => Sc[xi(x)]);
    }
    // скважина и бур
    const dr = q.drill ?? 0, hole = q.hole ?? 0, leak = q.leak ?? 0;
    const bTop = floorY, bBot = L1[1], dBot = lerp(S(0, 0, 0), bBot, dr);
    bore.m.visible = dr > 0.01 && dBot < bTop - 0.05;
    if (bore.m.visible) bore.set(dBot, 0.2, bTop + 0.05, 0.2);
    const rigOn = (q.rig ?? 0) < 0.02;
    pipe.visible = rigOn && dr > 0.01 && Lw > -3; pipe.scale.y = Math.max(0.01, 0.75 + Lw - S(0, 0, 0)); pipe.position.set(0, (0.75 + Lw + S(0, 0, 0)) / 2, -0.3);
    stream.m.visible = leak > 0.01;
    if (stream.m.visible) {
      stream.set(bBot, 0.22 + hole * 0.6, bTop + 0.05, (0.22 + hole * 3.2) * Math.min(1, leak * 3));
      const jw = 0.3 + hole * 0.8;
      jet.visible = true; jet.scale.set(jw, L1[1] - L1[0], 1); jet.position.set(0, (L1[0] + L1[1]) / 2, 0.04);
    } else jet.visible = false;
    foam.forEach((m, i) => { const u = ((i / foam.length + t * 0.9) % 1 + 1) % 1; m.visible = leak > 0.3 && i / foam.length < leak; m.position.set(Math.sin(i * 3.1) * (0.15 + hole * 0.5) * (1 - u * 0.5), lerp(bTop, L1[0], u), 0.05); m.scale.setScalar(0.6 + hole); });
    const mf = q.mine ?? 0;
    roomW.forEach((lv, li) => lv.forEach((m) => { const {r, L} = m.userData, f = sm(li === 0 ? mf * 1.6 : mf * 1.6 - 0.6), h = (L[1] - L[0]) * f; m.visible = f > 0.01; m.scale.set(r[1] - r[0], Math.max(0.01, h), 1); m.position.set((r[0] + r[1]) / 2, L[0] + h / 2, 0.04); }));
    // клеть
    const es = q.esc ?? 0, cy = lerp(L2[0], base(-22.6, -1) - 1.0, sm(es));
    cage.position.set((SHAFT[0] + SHAFT[1]) / 2, cy, -0.9); cable.scale.y = Math.max(0.01, 12 - cy); cable.position.set((SHAFT[0] + SHAFT[1]) / 2, (cy + 12) / 2, -0.95);

    // буровая
    const rg = sm(q.rig ?? 0);
    rig.visible = rg < 0.97;
    { const x = lerp(0, 0.3, rg), z = -1.6, y = surf(x, z, Lw, v) - rg * 15; rig.position.set(x, y + 0.1 + 0.06 * Math.sin(t * 1.3), z); rig.rotation.set(0.03 * Math.sin(t), 0, 0.02 * Math.sin(t * 0.8) + 0.75 * rg); }
    // баржи
    const bg = q.bg ?? 0, pop = q.pop ?? 0;
    barges.forEach((g, i) => {
      const u = Math.min(1, Math.max(0, (bg - i * 0.055) / 0.4)), d = g.userData;
      const pu = i < 9 ? Math.min(1, Math.max(0, (pop - i * 0.06) / 0.45)) : 0;
      if (u >= 0.98 && pu > 0.01) {
        g.visible = true; const y = surf(d.px, d.pz, Lw, v) - 2.2 * (1 - sm(pu));
        g.position.set(d.px, y + 0.2 + 0.05 * Math.sin(t * 1.7 + i), d.pz); g.rotation.set(0.25 * (1 - pu) * Math.sin(i), d.pyaw, 0.3 * (1 - pu)); return;
      }
      g.visible = u < 0.98 && (Lw > S(d.x0, d.z0, c) + 0.3 || u > 0);
      const a0 = Math.atan2(d.z0, d.x0), r0 = Math.hypot(d.x0, d.z0), uu = sm(u), a = a0 + 2.4 * uu, rr = r0 * (1 - uu) + 0.5 * uu;
      const x = Math.cos(a) * rr, z = Math.min(-1.8, Math.sin(a) * rr), y = surf(x, z, Lw, v) - 4 * sm((u - 0.65) / 0.35);
      g.position.set(x, y + 0.2 + 0.05 * Math.sin(t * 1.7 + i), z); g.rotation.set(0.5 * uu * Math.sin(i), d.yaw + a * 1.2, 0.4 * uu);
    });
    // водопад из канала
    const fl = q.fall ?? 0;
    fall.visible = fl > 0.01; fallFoam.forEach((m) => (m.visible = fl > 0.2));
    if (fall.visible) {
      const xL = 15.4, yL = -0.25, xB = 11.4;
      for (let i = 0; i <= NF; i++) for (let j = 0; j <= NW; j++) {
        const u = i / NF, z = -7 + (j / NW - 0.5) * 3.2, k = (i * (NW + 1) + j) * 3;
        const yB = S(xB, z, c) + 0.1, x = lerp(xL, xB, u * (2 - u) * 0.5 + u * 0.5), y = lerp(yL, yB, u * u) * fl + yL * (1 - fl);
        fP[k] = x; fP[k + 1] = y; fP[k + 2] = z;
        const s = 0.5 + 0.5 * Math.sin(u * 22 - t * 9 + j * 1.3); tb.set('#5aaee8').lerp(cF, 0.25 + 0.6 * s * u); tb.toArray(fC, k);
      }
      fG.attributes.position.needsUpdate = true; fG.attributes.color.needsUpdate = true;
      fallFoam.forEach((m, i) => { const [o1, o2] = m.userData.o, ph = ((t * 0.7 + o1) % 1); const z = -7 + (o2 - 0.5) * 3.4; m.position.set(11.2 - ph * 1.5, S(11.2, z, c) + 0.3 + ph * 0.8, z); m.scale.setScalar((0.5 + ph) * fl); });
    }
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
