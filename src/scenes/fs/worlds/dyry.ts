// @ts-nocheck
// Мир «Топ-5 голубых дыр» (06.12, по образцу ozera): мелкая бирюзовая лагуна, срез морского дна, пять дыр в ряд, 1 ед. = 10 м.
// Дахаб (арка в открытое море на 55 м), Белиз (чаша 300 м), Дин (узкая горловина, внизу зал), Драконья (робот на дне),
// Таам Джа (зонд на 420 м, дна нет). Параметры: p5..p1 — зонд до дна, rob — робот, ice — море уходит на 120 м вниз (ледниковый период).
import * as THREE from 'three';
import {makeKit, cutFace, hills, rnd, sm, lerp, hash3, vnoise} from '../kit';

const BOT = -110, SB = -0.8;
export const HOLES = [
  {k: 'p5', x: -52, R: 3.0, rb: 1.6, D: 10.2, p: 4},     // Дахаб
  {k: 'p4', x: -24, R: 16, rb: 9, D: 12.4, p: 2.2},      // Белиз
  {k: 'p3', x: 6, R: 1.6, rb: 1.3, D: 20.2, p: 6},       // Дин (зал — накладкой на срезе)
  {k: 'p2', x: 28, R: 6.5, rb: 1.2, D: 30.1, p: 3},      // Драконья
  {k: 'p1', x: 52, R: 6.5, rb: 3.5, D: 120, p: 4, tape: 42}, // Таам Джа
];
export function S(x, z) {
  let h = SB + 0.12 * vnoise(x * 0.3, 1, z * 0.3) - 0.06 * Math.sin(x * 0.7 + z * 0.4);
  h = lerp(h, -62, sm((-57.6 - x) / 2.5) * (1 - sm((-z - 6) / 6)));
  h = lerp(h, 1.0 + 1.6 * sm((-z - 20) / 24) + 0.35 * vnoise(x * 0.2, 2, z * 0.2), sm((-36 - x) / 8) * sm((-z - 12) / 8));
  h = lerp(h, 0.45 + 0.2 * vnoise(x * 0.25, 4, z * 0.25), sm((x - 64) / 8) * sm((-z - 24) / 8));
  h = lerp(h, 0.9, sm((5 - Math.hypot(x + 4, (z + 32) * 1.4)) / 2.5));
  for (const g of HOLES) {
    const r = Math.hypot(x - g.x, z); if (r >= g.R) continue;
    const u = Math.max(0, (r - g.rb) / (g.R - g.rb));
    h = Math.min(h, SB - (g.D + SB) * (1 - Math.pow(u, g.p)) - 0.0);
  }
  return Math.max(h, BOT + 0.5);
}
const LV = [null, -1.3, -6, -16, -30, -46, BOT];
const LAYERS = ['sand', 'lime', 'limeB', 'limeC', 'rockD', 'deep'];
const COL = {sand: '#efd9a4', lime: '#ddd0ae', limeB: '#c8b690', limeC: '#ad9d82', rockD: '#8c8492', deep: '#6c6878'};
const bound = (k, x) => (k === 0 ? S(x, 0) : Math.min(S(x, 0), LV[k]));
const grad = (stops) => { const C = stops.map(([y, c]) => [y, new THREE.Color(c)]); return (y, out) => {
  if (y >= C[0][0]) return out.copy(C[0][1]);
  for (let i = 1; i < C.length; i++) if (y >= C[i][0]) return out.copy(C[i - 1][1]).lerp(C[i][1], (C[i - 1][0] - y) / (C[i - 1][0] - C[i][0]));
  return out.copy(C[C.length - 1][1]); }; };
const wcol = grad([[0, '#62d2d4'], [-1.5, '#3cb2cf'], [-5, '#2373b0'], [-12, '#16467f'], [-25, '#0c2a58'], [-42, '#071838'], [-64, '#040b1e']]);
const ccol = grad([[0, '#5f574d'], [-12, '#3e3a3a'], [-30, '#2a272b'], [-64, '#151417']]);
const gcolW = grad([[SB + 0.2, '#f1e2b4'], [-1.4, '#d9d4a8'], [-3, '#7cb7ae'], [-8, '#2f6f96'], [-20, '#163a66'], [-64, '#0c2244']]);
const gcolL = grad([[3.5, '#c79c6c'], [1.6, '#d8b68a'], [0.3, '#e9d4a2'], [0, '#e9d4a2']]);

export const T = {
  h5: [-25.7, -2.5, 0.05], arch: [-28.4, -3.25, 0.05], sea5: [-31.5, -6, 0.05], h4: [-12, -3.5, 0.05], h4w: [-15.5, 0.1, -1.5],
  h3m: [3, -0.8, 0.05], h3c: [4.6, -5.5, 0.05], h3d: [3.3, -9.6, 0.05], h3p: [3, 0.3, -0.8], h2: [14.3, -8, 0.05], rob: [14.45, -14.6, 0.15],
  h1: [26.3, -15, 0.05], h1e: [26.3, -21, 0.05], h1q: [26, -26, 0.05], boat1: [26.25, 0.35, -1], dry: [-12, -3, 0.05], dry2: [14, -8, 0.05],
};
export const CAMS = {
  hook0: {pos: [27.75, -1.5, 20], look: [26.2, -2.75, 0], fov: 40},
  hook: {pos: [27.5, -12, 38], look: [26.2, -13, 0], fov: 40},
  wide: {pos: [-43, 13, 37], look: [4, -2.5, -3], fov: 40},
  h5: {pos: [-26.75, -2.25, 18], look: [-27.25, -2.75, 0], fov: 40},
  h4: {pos: [-12, 12, 41], look: [-12, -2.6, -3], fov: 40},
  h3: {pos: [3.3, -4, 22], look: [3.1, -5, 0], fov: 40},
  h2: {pos: [14.3, -6.5, 29], look: [14.1, -7.5, 0], fov: 40},
  h1: {pos: [26.3, -10, 35], look: [26.1, -11, 0], fov: 40},
  ice: {pos: [44, 8, 43], look: [5, -7, -3], fov: 40},
  fin: {pos: [46, 15, 52], look: [11, -5, -4], fov: 40},
  cover: {pos: [32, 3, 30], look: [23, -7, -2], fov: 40},
};

export function build(scene0, sky) {
  // мир строится в метрах/10 и уменьшается вдвое (1 ед. сцены = 20 м), чтобы камеры были ближе и не тонули в дымке
  const scene = new THREE.Group(); scene.scale.setScalar(0.5); scene0.add(scene);
  const Kt = makeKit(scene, {...COL, leaf: '#4f9c4e', leaf2: '#86c25c', palmLeaf: '#4f9a58', coralA: '#e0884a', coralB: '#cdb44c', coralC: '#6aa07a',
    hull: '#f4f1ea', hullB: '#2f6fa8', hullR: '#c9553c', deckW: '#c9a77a', buoy: '#f09a3a', mtn: '#c49a72', coast: '#7fae6a', robot: '#f2c230', houseW: '#f3eee4'});
  const {add, box, cyl, blob, tree, cloud} = Kt;
  const X0 = -76, X1 = 80, Z0 = -60, DX = 0.5;
  cutFace(Kt, LAYERS, bound, X0, X1, [], 0, DX);
  // дно и берег: гранёная сетка с цветом по глубине
  {
    const xs = [], zs = []; for (let x = X0; x <= X1 + 1e-6; x += DX) xs.push(x); for (let z = 0; z >= Z0 - 1e-6; z -= z > -8 ? 0.5 : 1.0) zs.push(z);
    const P = [], I = [], C = [], c = new THREE.Color();
    for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) {
      const x = xs[i], z = zs[j] + (j > 0 && j < zs.length - 1 ? (hash3(i, j, 2) - 0.5) * 0.2 : 0), y = S(x, z);
      P.push(x, y, z); (y > 0 ? gcolL : gcolW)(y + (j > 0 ? (hash3(i, j, 5) - 0.5) * 0.25 : 0), c); C.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + 1, cc = a + xs.length, d = cc + 1; I.push(a, b, cc, b, d, cc); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    const ng = g.toNonIndexed(); ng.computeVertexNormals();
    const m = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1})); m.receiveShadow = true; scene.add(m);
  }
  // дальний план: горы Синая слева, низкий берег справа (ниже воды — под непрозрачным морем)
  hills(Kt, 'mtn', -95, -190, (x, z) => (x < -44 ? lerp(-14, 2 + 13 * sm((-z - 95) / 60) * (0.6 + 0.4 * Math.sin(x * 0.09 + 1)), sm((-44 - x) / 34)) + 2 * vnoise(x * 0.1, 0, z * 0.1) : -14), 3);
  hills(Kt, 'coast', -110, -200, (x, z) => (x > 20 ? lerp(-14, 1.5 + 4 * sm((-z - 110) / 40) * (0.6 + 0.4 * Math.sin(x * 0.05)), sm((x - 20) / 16)) : -14), 5);
  // камни в слоях
  { const r = rnd(3); for (let i = 0, n = 0; i < 900 && n < 70; i++) { const x = lerp(-56, 74, r()), y = lerp(-62, -1.6, r()), rr = 0.2 + r() * 0.4; if (y > S(x, 0) - rr - 0.3) continue; if (Math.abs(x - 6) < 6 && y > -21) continue; add(blob(rr, n, 0.25, 1.3, 1.3, 0.8, 0.5), 'stone', x, y, 0.02, {cast: false, rot: [0, 0, r() * 3]}); n++; } }
  // кораллы по краям дыр (под водой, видны сквозь гладь)
  { const r = rnd(17), roles = ['coralA', 'coralB', 'coralC'];
    for (let i = 0, n = 0; i < 2000 && n < 90; i++) { const g = HOLES[n % 5], a = -Math.PI * r(), rr = g.R + 0.6 + r() * 3.5, x = g.x + Math.cos(a) * rr, z = Math.sin(a) * rr; if (z > -0.6) continue; const y = S(x, z); if (y > -0.4 || y < -1.6) continue;
      add(blob(0.25 + r() * 0.35, n + 40, 0.3, 1.6, 1.2, 0.7, 1.1), roles[n % 3], x, y + 0.1, z, {cast: false}); n++; } }

  // вода на срезе: столб от дна до уровня моря L; выше L внутри дыр — сухая пещера; накладки: зал Дина и арка Дахаба
  const front = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({vertexColors: true})); front.renderOrder = 4; scene.add(front);
  const over = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({vertexColors: true})); over.position.z = 0.06; over.renderOrder = 6; scene.add(over);
  const line = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.1), new THREE.MeshBasicMaterial({color: '#d8f6f4'})); line.renderOrder = 7; scene.add(line);
  const dean = HOLES[2];
  const deanHW = (y) => (y > -2.6 ? 0 : (1.6 + 3.6 * sm((-2.6 - y) / 3)) * (1 - 0.35 * sm((y + 17.5) / -2.7)));
  const archTop = (x) => -5.5 - 0.35 * ((x + 56.7) / 1.9) ** 2, archBot = -7.6;
  let lastL = 1;
  const setL = (L) => {
    if (Math.abs(L - lastL) < 1e-4) return; lastL = L;
    const c = new THREE.Color();
    const wf = (y) => wcol(y, c), cf = (y) => ccol(y, c), fill = (y) => (y < L + 1e-6 ? wcol(y, c) : ccol(y, c));
    const P = [], C = [], quad = (P, C, x1, x2, ya1, yb1, ya2, yb2, f) => { for (const [xx, yy] of [[x1, ya1], [x2, ya2], [x2, yb2], [x1, ya1], [x2, yb2], [x1, yb1]]) { P.push(xx, yy, 0); f(yy); C.push(c.r, c.g, c.b); } };
    const steps = (P, C, x1, x2, lo1, hi1, lo2, hi2, f = fill) => {
      // делим столб по уровню L и по сетке глубины (для градиента)
      const cuts = [-42, -25, -12, -5, -1.5, L].sort((a, b) => a - b);
      const ys1 = [lo1, ...cuts.filter((y) => y > lo1 && y < hi1), hi1], ys2 = [lo2, ...cuts.filter((y) => y > lo2 && y < hi2), hi2];
      if (ys1.length === ys2.length) { for (let k = 0; k < ys1.length - 1; k++) quad(P, C, x1, x2, ys1[k], ys1[k + 1], ys2[k], ys2[k + 1], f); }
      else { const n = 8; for (let k = 0; k < n; k++) quad(P, C, x1, x2, lerp(lo1, hi1, k / n), lerp(lo1, hi1, (k + 1) / n), lerp(lo2, hi2, k / n), lerp(lo2, hi2, (k + 1) / n), f); }
    };
    for (let x = X0; x < X1 - 1e-6; x += 0.25) {
      const b1 = S(x, 0), b2 = S(x + 0.25, 0), w = Math.min(L, 0);
      // вода: от дна до уровня моря
      if (b1 < w || b2 < w) steps(P, C, x, x + 0.25, Math.min(b1, w), w, Math.min(b2, w), w, wf);
      // сухая часть дыры выше уровня (только в самих дырах, не в открытом море) — тёмная пещера
      if (x > -57 && w < -0.95 && (b1 < -0.95 || b2 < -0.95)) {
        const lo1 = Math.max(b1, w), lo2 = Math.max(b2, w), hi1 = Math.max(lo1, Math.min(-0.95, Math.max(b1, -0.95))), hi2 = Math.max(lo2, Math.min(-0.95, Math.max(b2, -0.95)));
        if (hi1 > lo1 + 1e-4 || hi2 > lo2 + 1e-4) steps(P, C, x, x + 0.25, lo1, Math.max(lo1, -0.95), lo2, Math.max(lo2, -0.95), cf);
        void hi1; void hi2;
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    front.geometry.dispose(); front.geometry = g;
    // накладки
    const Q = [], D = [];
    for (let y = -2.6; y > -20.2 + 1e-6; y -= 0.25) { const y2 = y - 0.25, h1 = deanHW(y), h2 = deanHW(y2);
      for (const [xa, xb, xc, xd] of [[dean.x - h1, dean.x - 1.2, dean.x - h2, dean.x - 1.2], [dean.x + 1.2, dean.x + h1, dean.x + 1.2, dean.x + h2]]) {
        for (const [xx, yy] of [[xa, y], [xc, y2], [xd, y2], [xa, y], [xd, y2], [xb, y]]) { Q.push(xx, yy, 0); fill(yy); D.push(c.r, c.g, c.b); } } }
    for (let x = -58.6; x < -54.8 - 1e-6; x += 0.2) { const x2 = x + 0.2;
      for (const [xx, yy] of [[x, archBot], [x2, archBot], [x2, archTop(x2)], [x, archBot], [x2, archTop(x2)], [x, archTop(x)]]) { Q.push(xx, yy, 0); fill(yy); D.push(c.r, c.g, c.b); } }
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); g2.setAttribute('color', new THREE.Float32BufferAttribute(D, 3));
    over.geometry.dispose(); over.geometry = g2;
    line.scale.x = X1 - X0; line.position.set((X0 + X1) / 2, L - 0.05, 0.08); line.visible = L > -0.5;
  };

  // гладь: ближняя полупрозрачная (видно дыры), дальняя — непрозрачная
  const top = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, -Z0), Kt.M('water', {water: 1, opacity: 0.5, smooth: true})); top.material.color.set('#4cc8d4'); top.geometry.rotateX(-Math.PI / 2); top.geometry.translate((X0 + X1) / 2, 0, Z0 / 2); top.renderOrder = 5; scene.add(top);
  const seaM = new THREE.MeshStandardMaterial({color: '#3fa9c9', roughness: 0.6});
  const far = new THREE.Group(); scene.add(far);
  for (const [w, d, x, z] of [[800, 360, 0, Z0 - 180], [400 + X0, -Z0, (X0 - 400) / 2, Z0 / 2], [400 - X1, -Z0, (X1 + 400) / 2, Z0 / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(Math.abs(w), d), seaM); m.rotation.x = -Math.PI / 2; m.position.set(x, 0, z); m.receiveShadow = true; far.add(m); }

  // берег Дахаба: домики-кафе и пальмы; островок у Белиза; мангры справа
  const palm = (x, y, z, h, a) => { const lean = 0.5, dx = Math.cos(a) * lean, dz = Math.sin(a) * lean * 0.5;
    Kt.tube([[x, y, z], [x + dx * 0.3, y + h * 0.5, z + dz * 0.3], [x + dx, y + h, z + dz]], 0.13, 'trunk', {n: 10, rs: 6});
    for (let i = 0; i < 7; i++) { const b = i / 7 * Math.PI * 2 + a; const lf = box(2.0, 0.06, 0.5, 'palmLeaf', x + dx + Math.cos(b) * 0.9, y + h - 0.25, z + dz + Math.sin(b) * 0.9, {r: 0.02}); lf.rotation.set(0, -b, -0.45); } };
  { const r = rnd(5);
    for (let i = 0; i < 5; i++) { const x = -70 + i * 6 + r() * 2, z = -19 - r() * 3, y = S(x, z); box(3, 1.6, 2.4, 'houseW', x, y + 0.75, z, {r: 0.05}); box(3.3, 0.18, 2.7, 'deckW', x, y + 1.62, z, {r: 0.03}); }
    for (let i = 0; i < 9; i++) { const x = -72 + i * 4 + r() * 2, z = -15.5 - r() * 2; palm(x, S(x, z) - 0.05, z, 2.6 + r() * 1.2, r() * 6); }
    for (let i = 0; i < 4; i++) { const x = -6 + i * 1.3 + r(), z = -32 + (r() - 0.5) * 2; palm(x, S(x, z) - 0.05, z, 2.2 + r(), r() * 6); }
    for (let i = 0; i < 14; i++) { const x = 66 + r() * 14, z = -27 - r() * 30; tree(x, S(x, z) - 0.05, z, 0.8 + r() * 0.4, 0.6 + r() * 0.3, 300 + i); } }

  // лодки над дырами (на воде, чуть за срезом), платформа фридайверов над Дином
  const boats = [];
  const boat = (x, z, rot, hullRole, big = 1) => { const g = new THREE.Group(); g.position.set(x, 0.2, z); g.rotation.y = rot; scene.add(g);
    box(2.6 * big, 0.5, 1.0 * big, 'hull', 0, 0, 0, {parent: g, r: 0.18}); box(2.7 * big, 0.14, 1.04 * big, hullRole, 0, -0.12, 0, {parent: g, r: 0.05, cast: false});
    box(0.9 * big, 0.55, 0.75 * big, 'hull', -0.4 * big, 0.5, 0, {parent: g, r: 0.08}); box(0.75 * big, 0.2, 0.06, 'glassDark', -0.4 * big, 0.6, 0.39 * big, {parent: g, r: 0.02, cast: false});
    cyl(0.04, 0.04, 1.2, 'metal', 0.9 * big, 0.7, 0, {parent: g, cast: false}); boats.push(g); return g; };
  boat(-50.6, -1.6, 0.25, 'hullB'); boat(-21, -3, -0.3, 'hullB'); boat(28.6, -1.6, 0.1, 'hullR', 1.3); boat(52.4, -1.6, -0.1, 'hullB', 1.2);
  const plat = new THREE.Group(); plat.position.set(dean.x + 0.6, 0.12, -1.4); scene.add(plat); boats.push(plat);
  box(2.2, 0.22, 2.2, 'buoy', 0, 0, 0, {parent: plat, r: 0.06}); for (const s of [-1, 1]) box(0.12, 0.6, 0.12, 'metal', s * 0.9, 0.35, 0.9, {parent: plat, cast: false});
  // зонды (жёлтый трос с грузом): в каждой дыре от лодки до дна
  const tapes = HOLES.map((g) => {
    const len = (g.tape ?? g.D) - 0.25, x = g.x + 0.6;
    const tg = new THREE.PlaneGeometry(0.16, 1); tg.translate(0, -0.5, 0);
    const m = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({color: '#ffd23a'})); m.position.set(x, 0.2, 0.1); m.renderOrder = 8; scene.add(m);
    const w = box(0.4, 0.5, 0.3, 'dark', x, 0, 0.14, {cast: false}); w.renderOrder = 8;
    return {m, w, len};
  });
  // робот Драконьей дыры
  const rob = new THREE.Group(); scene.add(rob);
  { box(1.0, 0.6, 0.6, 'robot', 0, 0, 0, {parent: rob, r: 0.1}); box(0.25, 0.25, 0.1, 'lamp', 0.38, 0.05, 0.31, {parent: rob, r: 0.04, cast: false, mat: {emissive: 1, ei: 1.4}});
    for (const s of [-1, 1]) cyl(0.12, 0.12, 0.3, 'dark', s * 0.62, -0.05, 0, {parent: rob, rot: [0, 0, Math.PI / 2], cast: false}); }
  const robC = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 1).translate(0, -0.5, 0), new THREE.MeshBasicMaterial({color: '#2b2d33'})); robC.renderOrder = 8; scene.add(robC);
  const clouds = [cloud(sky, -24, 24, -52, 2.0, 51), cloud(sky, -2, 28, -58, 2.3, 52), cloud(sky, 15, 22, -48, 1.7, 53), cloud(sky, 32, 27, -60, 2.4, 54), cloud(sky, 48, 23, -50, 1.8, 55)];

  const animate = (q) => {
    const t = q.t ?? 0, ice = Math.max(0, Math.min(1, q.ice ?? 0)), L = -12 * sm(ice);
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.15 + 0.04 * i); });
    setL(L); top.position.y = L; far.position.y = L;
    const bs = 1 - sm(ice / 0.25);
    boats.forEach((b, i) => { b.position.y = (b === plat ? 0.12 : 0.2) + 0.05 * Math.sin(t * 1.4 + i); b.visible = bs > 0.01; b.scale.setScalar(Math.max(0.001, bs)); });
    HOLES.forEach((g, i) => { const T_ = tapes[i], p = sm(Math.max(0, Math.min(1, q[g.k] ?? 0))) * bs, l = Math.max(0.001, T_.len * p);
      T_.m.scale.y = l; T_.m.visible = T_.w.visible = p > 0.005; T_.w.position.y = 0.2 - l - 0.2; });
    const rp = sm(Math.max(0, Math.min(1, q.rob ?? 0))), ry = lerp(-0.4, -29.4, rp);
    rob.position.set(28.9 + 0.3 * Math.sin(t * 0.8) * (1 - rp), ry, 0.35); rob.visible = robC.visible = rp > 0.005 && bs > 0.01; rob.scale.setScalar(Math.max(0.001, bs)); robC.scale.x = Math.max(0.001, bs);
    robC.position.set(28.9, 0.2, 0.3); robC.scale.y = Math.max(0.001, 0.2 - ry - 0.3);
  };
  animate({t: 0});
  return {animate, T, wins: Kt.wins, lamps: Kt.lamps};
}
