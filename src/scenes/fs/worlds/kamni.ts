// @ts-nocheck
// Мир «Топ-5 самых тяжёлых камней, которые сдвинули люди» (21.12, «Разберём!»). 1 ед. = 2 м. Станции вдоль x (камера с +z):
// №1 Гром-камень (снег, x=G) · №2 Баальбек (песок, x=B) · №3 Аксум (красная земля, x=A) · №4 Рим, обелиск (трава, x=R) · №5 Лос-Анджелес (асфальт, x=L).
// q: t, go (0..1 камень едет на шарах), relay (0..1 рельс из-за спины переносят вперёд), bl (0..1 третий блок въезжает),
//    st (0..1 стелу поднимают 60°→88°), fall (0..1 падение), brk (0..1 куски расходятся), ob (0..1 обелиск встаёт), la (0..1 тягач едет)
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 1;
export const SKYFOLLOW = true;
const G = -100, B = -52, A = -8, R = 36, L = 100;
const GS = 10; // путь Гром-камня, ед.
const SL = 1.09; // верх саней
export const T = {
  g: [G + GS * 0.5, 4.2, 0.6], balls: [G + GS * 0.5 + 2.6, 0.5, 2.3], rail: [G + GS + 6, 0.35, 1.6], cap: [G + 17.5, 1.2, 4],
  bl: [B + 9.6, 5.2, 0.1], wall: [B - 6, 2.0, 0.1], cols: [B - 2, 12, -3.5], ramp: [B + 24, 1.2, 0.5],
  st: [A, 15.5, 0], stLying: [A + 9, 1.9, 0.6], ez: [A - 9, 9.5, -5],
  ob: [R, 12.5, 0], tower: [R + 2.6, 15.5, 2.6], capR: [R + 9, 1.0, 7],
  la: [L + 2, 4.0, 4], blS: [B + 26, 5.4, 0.1], h7: [B - 14, 3.6, 0.1], sled: [G + 8.3, 1.0, 2.2], truck: [L - 8, 1.6, 4.9],
};
export const CAMS = {
  g1: {pos: [-86, 6, 20], look: [-99, 2.6, 0], fov: 42},
  g2: {pos: [-84, 6.5, 21], look: [-97.5, 2.5, 0.5], fov: 42},
  g3: {pos: [-97, 10, 26], look: [-96, 2.2, 0], fov: 42},
  gBall: {pos: [-87.8, 1.0, 5.2], look: [-91.5, 0.55, 1.5], fov: 42},
  all: {pos: [165, 36, 50], look: [20, 2, -4], fov: 42},
  l1: {pos: [122, 9, 30], look: [102, 3, 2], fov: 42},
  l2: {pos: [116, 5.5, 20], look: [104, 3, 3], fov: 42},
  r1: {pos: [56, 12, 34], look: [35, 7, 0], fov: 42},
  r2: {pos: [50, 10, 30], look: [35, 8, 0], fov: 42},
  a1: {pos: [14, 12, 36], look: [-4, 8, 0], fov: 42},
  a2: {pos: [18, 6, 14], look: [2, 1.5, 0], fov: 42},
  b1: {pos: [-16, 10, 18], look: [-26, 5, 0], fov: 42},
  b2: {pos: [-33, 9, 36], look: [-48, 8, -1], fov: 42},
  allB: {pos: [150, 30, 40], look: [10, 2, -4], fov: 42},
  l3: {pos: [110, 6, 22], look: [103, 3, 2], fov: 42},
  r3: {pos: [46, 16, 30], look: [34, 9, 0], fov: 42},
  a1b: {pos: [10, 10, 32], look: [-2, 8, 0], fov: 42},
  a3: {pos: [20, 8, 18], look: [3, 1.2, 0], fov: 42},
  b1b: {pos: [-20, 12, 28], look: [-37, 5, 0], fov: 42},
  b3: {pos: [-30, 14, 46], look: [-50, 9, -2], fov: 42},
  g4: {pos: [-86, 14, 30], look: [-86, 1, 0], fov: 42},
  gq1: {pos: [-82, 10, 30], look: [-93, 3, 0], fov: 42},
  bq1: {pos: [-34, 11, 40], look: [-50, 7, 0], fov: 42},
  gEnd: {pos: [-74, 5, 15], look: [-86, 2.8, 0], fov: 42},
  cover: {pos: [-80, 7.5, 22], look: [-95, 3, 0], fov: 42},
};

export function build(scene, sky) {
  const K = makeKit(scene, {granite: '#b3a49a', graniteD: '#958780', bronze: '#c98a3e', lime1: '#e2cfa8', lime2: '#d3bd94', lime3: '#c9b28a', tri: '#ecd9a8', ramp: '#dcbf8a',
    basalt: '#8f8a84', obel: '#b9786a', ochre: '#e3b979', ochre2: '#d99e6a', orange: '#e0773c', yellowL: '#f2c23a', palm: '#5f9a4e', curb: '#c9c6bf'});
  const {add, box, cyl, cloud, M, blob} = K;

  // свет и тени на весь мир; туман дальний
  const sun = scene.children.find((o) => o.isDirectionalLight && o.castShadow);
  if (sun) { const c = sun.shadow.camera; c.left = -135; c.right = 135; c.top = 135; c.bottom = -135; c.near = 1; c.far = 700; c.updateProjectionMatrix();
    sun.shadow.mapSize.set(3072, 3072); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.12; }
  if (scene.fog) { scene.fog.near = 110; scene.fog.far = 460; }

  // ── земля: одна сетка, грани окрашены по зонам (снег → песок → красная земля → трава → асфальтовый город)
  const zone = (x) => {
    const Z = [[-76, '#eef2f7', '#e6c993'], [-30, '#e6c993', '#c99066'], [14, '#c99066', '#93c160'], [60, '#93c160', '#a8c46e']];
    const c = new THREE.Color(Z[0][1]);
    for (const [x0, a, b] of Z) { const k = sm((x - x0 + 7) / 14); if (x > x0 - 7) c.set(a).lerp(new THREE.Color(b), k); }
    return c;
  };
  const gh = (x, z) => { const back = sm((-z - 30) / 80) * (8 + 10 * vnoise(x * 0.02, 3, z * 0.02)), side = sm((Math.abs(x + 9) - 150) / 60) * 10;
    return back + side + (Math.abs(z) > 26 || Math.abs(x + 9) > 125 ? 0.6 * vnoise(x * 0.12, 1, z * 0.12) : 0); };
  { const X0 = -260, X1 = 250, Z0 = -230, Z1 = 140, st = 3, nx = Math.round((X1 - X0) / st), nz = Math.round((Z1 - Z0) / st), P = [], Cc = [];
    const v = (i, j) => { const x = X0 + i * st, z = Z0 + j * st; return [x, gh(x, z), z]; };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = v(i, j), b = v(i + 1, j), c = v(i, j + 1), d = v(i + 1, j + 1);
      for (const tri of [[a, c, b], [b, c, d]]) { const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, cz = (tri[0][2] + tri[1][2] + tri[2][2]) / 3;
        const col = zone(cx); const f = 0.94 + 0.08 * hash3(cx, cz, 4); col.multiplyScalar(f);
        if (cx > L - 44 && cx < L + 50 && cz > 1.3 && cz < 6.7) col.set('#5d6170');
        for (const p of tri) { P.push(...p); Cc.push(col.r, col.g, col.b); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1})); m.receiveShadow = true; scene.add(m); }
  const Y = 0.03;

  // ── №1 Гром-камень: снег, ели, рельсы-жёлоба, шары, сани, вороты
  const gr = {};
  { const r = rnd(11);
    for (let i = 0; i < 26; i++) { const x = G - 40 + r() * 64, z = -10 - r() * 40; if (Math.abs(x - G - 8) < 14 && z > -14) continue; K.fir(x, gh(x, z) - 0.1, z, 1.6 + r() * 1.2, true); }
    for (let i = 0; i < 8; i++) { const x = G - 30 + r() * 12, z = 4 + r() * 20; K.fir(x, gh(x, z) - 0.1, z, 1.4 + r() * 0.8, true); }
  }
  // нижние рельсы: два жёлоба вдоль x на z=±1.5, отрезки по 4 ед.
  const railSeg = (parent, x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
    box(4.0, 0.16, 0.9, 'woodDark', 0, Y + 0.08, 0, {parent: g, r: 0.02}); for (const s of [-1, 1]) box(4.0, 0.14, 0.18, 'wood', 0, Y + 0.23, s * 0.36, {parent: g, r: 0.02});
    box(4.0, 0.04, 0.5, 'bronze', 0, Y + 0.18, 0, {parent: g, cast: false}); return g; };
  const railsGrp = new THREE.Group(); scene.add(railsGrp);
  for (let k = 0; k < 7; k++) for (const s of [-1, 1]) railSeg(railsGrp, G - 6 + k * 4.02, s * 1.5);
  gr.relay = new THREE.Group(); scene.add(gr.relay); for (const s of [-1, 1]) railSeg(gr.relay, 0, s * 1.5);
  // поперечные брусья-шпалы под рельсами (на снегу)
  for (let x = G - 7.5; x < G + 22; x += 2.2) box(0.35, 0.12, 4.6, 'woodDark', x, Y + 0.0, 0, {cast: false, r: 0.02});
  // сани + камень
  gr.g = new THREE.Group(); scene.add(gr.g);
  { const s = gr.g; box(8.0, 0.3, 4.6, 'woodDark', 0, SL - 0.15, 0, {parent: s, r: 0.04});
    for (const zz of [-1.5, 1.5]) { box(8.0, 0.2, 0.9, 'wood', 0, SL - 0.38, zz, {parent: s, r: 0.02}); box(8.0, 0.04, 0.5, 'bronze', 0, SL - 0.5, zz, {parent: s, cast: false}); }
    for (let x = -3.6; x <= 3.7; x += 1.2) box(0.25, 0.12, 4.8, 'wood', x, SL + 0.06, 0, {parent: s, cast: false, r: 0.02});
    const rock = add(blob(3.0, 7.3, 0.26, 1.2, 1.18, 0.62, 0.78, 2), 'granite', 0, SL + 1.95, 0, {parent: s});
    rock.rotation.y = 0.15;
    // передний брус для канатов
    box(0.5, 0.5, 4.2, 'woodDark', 4.1, SL + 0.15, 0, {parent: s, r: 0.03}); }
  // шары между жёлобами: катятся с половинной скоростью, по краям саней тают
  gr.balls = []; { const bg = new THREE.SphereGeometry(0.17, 12, 8);
    for (const zz of [-1.5, 1.5]) for (let k = 0; k < 10; k++) { const m = add(bg, 'bronze', 0, 0, zz, {mat: {rough: 0.45}}); gr.balls.push([m, k]); } }
  // вороты впереди: барабан + 4 рычага, канаты к саням
  const ropes = []; const rope = (r = 0.05) => { const m = cyl(r, r, 1, 'rope', 0, 0, 0, {seg: 5, cast: false}); ropes.push(m); return m; };
  const setRope = (m, a, b) => { const P0 = new THREE.Vector3(...a), P1 = new THREE.Vector3(...b), len = P0.distanceTo(P1); m.position.copy(P0).add(P1).multiplyScalar(0.5); m.scale.set(1, Math.max(0.001, len), 1);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), P1.clone().sub(P0).normalize()); };
  const capstan = (x, z, s = 1) => { const g = new THREE.Group(); g.position.set(x, Y, z); scene.add(g);
    box(2.4 * s, 0.2, 2.4 * s, 'woodDark', 0, 0.1, 0, {parent: g, r: 0.03, cast: false});
    const rot = new THREE.Group(); g.add(rot); cyl(0.45 * s, 0.5 * s, 1.5 * s, 'wood', 0, 0.95 * s, 0, {parent: rot, seg: 10}); cyl(0.6 * s, 0.6 * s, 0.14, 'woodDark', 0, 1.75 * s, 0, {parent: rot, seg: 10});
    for (let i = 0; i < 4; i++) { const b = box(5.2 * s, 0.14, 0.14, 'wood', 0, 1.55 * s, 0, {parent: rot, cast: false, r: 0.02}); b.rotation.y = i * Math.PI / 4; }
    return {g, rot, x, z}; };
  gr.caps = [capstan(G + GS + 9.5, -4.2), capstan(G + GS + 9.5, 4.2)]; gr.capRopes = gr.caps.map(() => rope(0.06));

  // ── №2 Баальбек: подиум из рядов блоков, трилитон на высоте 3,5 ед. (7 м), шесть колонн, насыпь-пандус
  const bl = {};
  { const r = rnd(23), rows = [[0, 1.2], [1.2, 1.15], [2.35, 1.15]];
    for (const [y0, h] of rows) { let x = B - 17; while (x < B + 14.4) { const w = Math.min(B + 14.4 - x, 2.6 + r() * 1.6);
      box(w - 0.06, h - 0.05, 6.0, ['lime1', 'lime2', 'lime3'][Math.floor(r() * 3)], x + w / 2, Y + y0 + h / 2, -3.0, {r: 0.06}); x += w; } }
    for (let k = 0; k < 2; k++) box(9.5, 2.0, 2.2, 'tri', B - 9.6 + k * 9.6, Y + 3.5 + 1.0, -1.1, {r: 0.08});
    box(28.8, 2.0, 3.6, 'lime3', B, Y + 3.5 + 1.0, -4.1, {r: 0.06}); // кладка за трилитоном
    bl.blk = box(9.5, 2.0, 2.2, 'tri', 0, 0, 0, {r: 0.08});
    // насыпь от земли до 3,5 ед.
    { const sh = new THREE.Shape(); sh.moveTo(B + 14.42, -0.2); sh.lineTo(B + 48, -0.2); sh.lineTo(B + 35, 3.5 + Y - 0.01); sh.lineTo(B + 14.42, 3.5 + Y - 0.01); sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, {depth: 3.2, bevelEnabled: false}); g.translate(0, 0, -2.7); add(g, 'ramp', 0, 0, 0); }
    bl.logs = []; for (let i = 0; i < 4; i++) bl.logs.push(cyl(0.18, 0.18, 2.6, 'woodDark', 0, 0, -1.1, {seg: 8, rot: [Math.PI / 2, 0, 0]}));
    // колонны храма Юпитера на подиуме
    for (let i = 0; i < 6; i++) { const x = B - 12 + i * 3.6; cyl(0.62, 0.68, 9.0, 'lime2', x, Y + 5.5 + 4.5 + 0.6, -4.2, {seg: 14}); box(1.6, 0.6, 1.6, 'lime3', x, Y + 5.8, -4.2, {r: 0.05});
      box(1.7, 0.7, 1.7, 'lime1', x, Y + 15.45, -4.2, {r: 0.08}); }
    box(19.8, 1.0, 2.0, 'lime1', B - 3, Y + 16.3, -4.2, {r: 0.06}); box(20.4, 0.7, 2.3, 'lime3', B - 3, Y + 17.15, -4.2, {r: 0.06});
    for (let i = 0; i < 7; i++) { const x = B - 18 + r() * 34, z = 6 + r() * 10; cyl(0.6, 0.62, 1.2 + r(), 'lime2', x, 0.45, z, {seg: 12, rot: [Math.PI / 2, r() * 3, 0]}); }
    for (let i = 0; i < 6; i++) { const x = B - 26 + r() * 52, z = -14 - r() * 20; add(blob(1.3, 60 + i, 0.15, 1, 0.7, 1.4, 0.7), 'leafDark', x, gh(x, z) + 2.4, z); cyl(0.12, 0.15, 1.2, 'trunk', x, gh(x, z) + 0.5, z, {seg: 6}); } }

  // ── №3 Аксум: стелы с «окнами», великая стела поднимается → падает → раскалывается
  const stele = (h, w, d, parent, x, y, z, rows) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    box(w, h, d, 'basalt', 0, h / 2, 0, {parent: g, r: 0.05}); cyl(w / 2, w / 2, d, 'basalt', 0, h, 0, {parent: g, seg: 12, ts: -Math.PI / 2, tl: Math.PI, rot: [Math.PI / 2, 0, Math.PI / 2]});
    for (let i = 0; i < rows; i++) { const yy = h * 0.18 + i * (h * 0.74 / rows); box(w + 0.1, 0.12, d + 0.1, 'graniteD', 0, yy, 0, {parent: g, cast: false, r: 0.02});
      for (const s of [-1, 1]) box(w * 0.26, h * 0.74 / rows * 0.45, 0.1, 'dark', s * w * 0.22, yy + h * 0.74 / rows * 0.45, d / 2 + 0.03, {parent: g, cast: false}); }
    box(w * 0.4, h * 0.1, 0.1, 'woodDark', 0, h * 0.06, d / 2 + 0.03, {parent: g, cast: false}); return g; };
  stele(10.5, 1.4, 0.9, scene, A - 9, Y, -5, 9); stele(7.5, 1.1, 0.8, scene, A - 15, Y, -9, 6); stele(5, 0.9, 0.7, scene, A - 5, Y, -12, 4);
  const ak = {}; ak.pivot = new THREE.Group(); ak.pivot.position.set(A, Y, 0); scene.add(ak.pivot);
  { const H = 16.5, W = 1.9, D = 1.2, cuts = [0, 4.2, 7.6, 10.9, 13.9, H]; ak.H = H; ak.W = W; ak.segs = [];
    for (let i = 0; i < 5; i++) { const h = cuts[i + 1] - cuts[i] - 0.02, g = new THREE.Group(); g.position.y = cuts[i]; ak.pivot.add(g);
      box(W, h, D, 'basalt', 0, h / 2, 0, {parent: g, r: 0.04});
      const n = Math.max(1, Math.round(h / 1.6)); for (let k = 0; k < n; k++) { const yy = 0.2 + k * (h / n);
        box(W + 0.1, 0.12, D + 0.1, 'graniteD', 0, yy, 0, {parent: g, cast: false, r: 0.02});
        for (const s of [-1, 1]) box(W * 0.26, h / n * 0.45, 0.1, 'dark', s * W * 0.22, yy + h / n * 0.45, D / 2 + 0.03, {parent: g, cast: false}); }
      if (i === 4) cyl(W / 2, W / 2, D, 'basalt', 0, h, 0, {parent: g, seg: 12, ts: -Math.PI / 2, tl: Math.PI, rot: [Math.PI / 2, 0, Math.PI / 2]});
      ak.segs.push({g, y0: cuts[i], rz: (hash3(i, 2, 3) - 0.5) * 0.25, ry: (hash3(i, 5, 1) - 0.5) * 0.3}); } }
  ak.ropes = [rope(0.07), rope(0.07)];
  ak.anchors = [[A - 22, Y + 0.4, -4], [A - 22, Y + 0.4, 4]];
  for (const a of ak.anchors) box(1.0, 0.8, 1.0, 'woodDark', a[0], Y + 0.4, a[2], {r: 0.05});
  ak.dust = []; for (let i = 0; i < 8; i++) { const m = add(blob(1.2, 80 + i, 0.2, 1.2, 1.3, 0.6, 1.1), 'sand', A + 3 + i * 1.9, 0.5, (i % 2 ? 1.6 : -1.6), {cast: false, mat: {water: 1, opacity: 0.5}, ro: 4}); m.visible = false; ak.dust.push(m); }
  { const r = rnd(31); for (let i = 0; i < 7; i++) { const x = A - 28 + r() * 46, z = -18 - r() * 20; if (Math.abs(x - A + 9) < 4) continue;
    cyl(0.14, 0.2, 2.6, 'trunk', x, gh(x, z) + 1.3, z, {seg: 6}); add(blob(2.2, 90 + i, 0.15, 1, 1.3, 0.3, 1.1), 'leaf', x, gh(x, z) + 2.8, z); } }

  // ── №4 Рим: обелиск (наклон 0..90°), деревянная башня, восемь воротов, дома
  const ro = {}; const OH = 12.75;
  box(2.6, 1.5, 2.6, 'stone', R, Y + 0.75, 0, {r: 0.06}); box(3.2, 0.3, 3.2, 'lime3', R, Y + 0.15, 0, {r: 0.04});
  ro.pivot = new THREE.Group(); ro.pivot.position.set(R - 0.65, Y + 1.52, 0); scene.add(ro.pivot);
  { const g = new THREE.Group(); g.position.x = 0.65; ro.pivot.add(g);
    const geo = new THREE.CylinderGeometry(0.62, 0.92, OH - 1.0, 4, 1); geo.rotateY(Math.PI / 4); add(geo, 'obel', 0, (OH - 1.0) / 2, 0, {parent: g});
    const pg = new THREE.ConeGeometry(0.62, 1.0, 4, 1); pg.rotateY(Math.PI / 4); add(pg, 'yellowL', 0, OH - 0.5, 0, {parent: g}); }
  // ложе-козлы под лежачим обелиском
  for (let i = 1; i < 4; i++) box(0.5, 1.4, 2.0, 'woodDark', R - 0.65 - i * 3.1, Y + 0.7, 0, {r: 0.03});
  // башня: 4 стойки, перекладины
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.5, 16, 0.5, 'wood', R + sx * 2.6, Y + 8, sz * 2.6, {r: 0.04});
  for (const y of [6, 11, 15.8]) { for (const sz of [-1, 1]) box(5.8, 0.4, 0.4, 'woodDark', R, Y + y, sz * 2.6, {r: 0.03}); for (const sx of y > 15 ? [-1, 1] : [1]) box(0.4, 0.4, 5.8, 'woodDark', R + sx * 2.6, Y + y, 0, {r: 0.03}); }
  ro.caps = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.3; ro.caps.push(capstan(R + Math.cos(a) * 11, Math.sin(a) * 9 + (Math.sin(a) > 0 ? 1 : -2), 0.8)); }
  ro.capRopes = ro.caps.map(() => rope(0.05)); ro.top = [rope(0.06), rope(0.06)];
  { const r = rnd(41), hs = [[R - 22, -16], [R - 12, -20], [R + 14, -18], [R + 24, -14], [R + 30, -6]];
    for (const [x, z] of hs) { const w = 6 + r() * 3, d = 5 + r() * 2, h = 4 + r() * 3, c = r() > 0.5 ? 'ochre' : 'ochre2';
      box(w, h, d, c, x, Y + h / 2, z, {r: 0.05}); const rf = new THREE.CylinderGeometry(0.01, d * 0.62, 1.4, 4, 1); rf.rotateY(Math.PI / 4); rf.scale(w / d, 1, 1);
      add(rf, 'roof', x, Y + h + 0.7, z);
      for (let fy = 1.4; fy < h - 0.6; fy += 1.6) for (let fx = -w / 2 + 1; fx < w / 2 - 0.6; fx += 1.4) box(0.6, 0.9, 0.1, 'shutter', x + fx, Y + fy, z + d / 2 + 0.05, {cast: false}); }
    for (let i = 0; i < 6; i++) { const x = R - 30 + i * 12 + r() * 3, z = -26 - r() * 8; cyl(0.15, 0.2, 2.0, 'trunk', x, gh(x, z) + 1, z, {seg: 6}); add(blob(1.8, 100 + i, 0.15, 1, 1.4, 0.45, 1.4), 'leafDark', x, gh(x, z) + 2.6, z); } }

  // ── №5 Лос-Анджелес: дорога, бордюры, фонари, пальмы, тягач со скалой
  for (const zz of [1.15, 6.85]) box(92, 0.22, 0.3, 'curb', L + 4, Y + 0.11, zz, {cast: false, r: 0.03});
  { const r = rnd(51);
    for (let x = L - 38; x < L + 46; x += 9) { cyl(0.08, 0.1, 5, 'dark', x, Y + 2.5, 8.0, {seg: 6}); box(1.2, 0.1, 0.12, 'dark', x - 0.5, Y + 5, 8.0, {cast: false});
      const m = add(new THREE.SphereGeometry(0.22, 10, 6), 'lamp', x - 1.0, Y + 4.85, 8.0, {mat: {emissive: 1, ei: 1.3}, cast: false}); }
    const palm = (x, z, h) => { const y0 = gh(x, z); cyl(0.16, 0.24, h, 'trunk', x, y0 + h / 2, z, {seg: 6});
      for (let i = 0; i < 7; i++) { const lf = new THREE.ConeGeometry(0.35, 3.2, 4, 1); lf.translate(0, 1.6, 0); lf.scale(1, 1, 0.3); const m = add(lf, 'palm', x, y0 + h, z); m.rotation.set(0, i * 0.9, 1.9); m.rotation.order = 'YXZ'; } };
    for (let x = L - 38; x < L + 46; x += 6.5) { const px = x + r() * 1.5, pz = 11 + r() * 2, ph = 7 + r() * 3; if (px > L - 6 && px < L + 26) continue; palm(px, pz, ph); }
    for (let i = 0; i < 6; i++) palm(L - 20 + i * 11 + r() * 3, -9 - r() * 4, 8 + r() * 3);
    for (let i = 0; i < 7; i++) { const x = L - 24 + i * 11, z = -20 - r() * 6, w = 7 + r() * 3, h = 3 + r() * 8, d = 6;
      box(w, h, d, i % 2 ? 'white' : 'wall', x, Y + h / 2, z, {r: 0.05});
      for (let fy = 1.2; fy < h - 0.6; fy += 1.4) box(w - 1, 0.5, 0.1, 'glassDark', x, Y + fy, z + d / 2 + 0.05, {cast: false}); } }
  const la = {}; la.g = new THREE.Group(); scene.add(la.g);
  { const g = la.g, Lr = 22;
    box(Lr, 0.45, 2.6, 'orange', 0, 1.0, 0, {parent: g, r: 0.04}); for (const s of [-1, 1]) box(Lr, 0.18, 0.12, 'dark', 0, 0.78, s * 1.25, {parent: g, cast: false});
    for (let x = -Lr / 2 + 1; x < Lr / 2 - 0.5; x += 1.05) for (const s of [-1, 1]) cyl(0.36, 0.36, 0.34, 'tyre', x, 0.39, s * 1.05, {parent: g, seg: 10, rot: [Math.PI / 2, 0, 0], cast: false});
    for (const s of [-1, 1]) { const cx = s * (Lr / 2 + 2.4); box(4.2, 1.2, 2.4, 'red', cx, 1.2, 0, {parent: g, r: 0.08}); box(1.8, 1.0, 2.3, 'red', cx + s * 1.1, 2.3, 0, {parent: g, r: 0.1});
      box(0.1, 0.6, 1.9, 'glassDark', cx + s * 2.02, 2.4, 0, {parent: g, cast: false});
      for (const dx of [-1.3, 0, 1.3]) for (const zz of [-1, 1]) cyl(0.42, 0.42, 0.4, 'tyre', cx + dx, 0.42, zz * 1.0, {parent: g, seg: 10, rot: [Math.PI / 2, 0, 0], cast: false});
      add(new THREE.SphereGeometry(0.13, 8, 6), 'lamp', cx + s * 2.12, 1.2, 0.8, {parent: g, mat: {emissive: 1, ei: 1.5}, cast: false}); }
    for (const s of [-1, 1]) box(7.5, 0.55, 0.25, 'curb', 0, 1.5, s * 1.45, {parent: g, r: 0.03});
    add(blob(1.75, 3.1, 0.22, 1.3, 1.0, 1.0, 0.82, 2), 'granite', 0, 1.22 + 1.6, 0, {parent: g});
    la.Lr = Lr; }

  const clouds = [cloud(sky, -120, 48, -200, 6, 51), cloud(sky, -30, 55, -230, 7, 52), cloud(sky, 60, 46, -190, 5.5, 53), cloud(sky, 140, 52, -150, 6, 54), cloud(sky, -200, 50, -120, 6.5, 55), cloud(sky, 200, 44, -60, 5, 56)];

  const animate = (q) => {
    const t = q.t;
    if (sun) { const d = sun.position.clone().sub(sun.target.position).normalize(); sun.position.copy(sun.target.position).addScaledVector(d, 300); }
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.07 * i); });
    // №1
    { const s = GS * (q.go ?? 0), x = G + s; gr.g.position.set(x, 0, 0);
      gr.balls.forEach(([m, k]) => { const u = (((k * 0.82 - s * 0.5) % 8.2) + 8.2) % 8.2 - 4.1; m.position.x = x + u;
        m.position.y = Y + 0.37; const e = Math.min(1, (4.1 - Math.abs(u)) / 0.5); m.scale.setScalar(Math.max(0.001, e)); m.rotation.z = -(x + u - G) / 0.17; });
      gr.caps.forEach((c, i) => { c.rot.rotation.y = s * 0.9 * (i ? -1 : 1); setRope(gr.capRopes[i], [c.x, Y + 1.0, c.z + (i ? -0.5 : 0.5)], [x + 4.35, SL + 0.15, i ? 1.6 : -1.6]); });
      const rl = sm(q.relay ?? 0), lift = Math.sin(rl * Math.PI) * 2.2; gr.relay.position.set(lerp(G - 10.02, G + 22.14, rl), lift, 0); }
    // №2
    { const b = sm(q.bl ?? 0), x = lerp(B + 28, B + 9.6, b), top = 3.5 + Y;
      bl.blk.position.set(x, top + 1.0 + 0.36 * sm((x - B - 9.6) / 1.5), -1.1);
      bl.logs.forEach((m, i) => { const lx = x - 3.6 + i * 2.4; m.visible = b < 0.97; m.position.set(lx, top + 0.18, -1.1); m.rotation.y = 0; }); }
    // №3
    { const st = sm(q.st ?? 0), f = q.fall ?? 0, ff = f * f, br = sm(q.brk ?? 0);
      const ang = f > 0 ? lerp(0.03, -Math.PI / 2, ff) : lerp(0.55, 0.03, st); // + — наклон к −x (поднимают), − — падение к +x
      ak.pivot.rotation.z = ang; ak.pivot.position.y = Y + ak.W / 2 * Math.abs(Math.sin(ang));
      ak.segs.forEach((s, i) => { s.g.position.y = s.y0 + br * i * 0.35; s.g.rotation.set(0, s.ry * br, s.rz * br); });
      ak.pivot.updateMatrixWorld(true); const tp = new THREE.Vector3(0, ak.H * 0.9, 0); ak.segs[4].g.localToWorld(tp.set(0, 1.5, 0));
      ak.ropes.forEach((r, i) => { r.visible = f < 0.04; if (r.visible) setRope(r, [tp.x, tp.y, tp.z + (i ? 0.5 : -0.5)], ak.anchors[i]); });
      const dv = f > 0.95 ? Math.min(1, (f - 0.95) / 0.05) * (1 - br) : 0;
      if (false) ak.dust.forEach((m, i) => { m.visible = dv > 0.02; m.scale.setScalar(0.6 + 0.8 * dv + br * 0.4); m.material.opacity = 0.45 * dv; m.position.y = 0.5 + br * 0.8; }); }
    // №4
    { const o = sm(q.ob ?? 0); ro.pivot.rotation.z = Math.PI / 2 * (1 - o);
      ro.pivot.updateMatrixWorld(true); const tp = new THREE.Vector3(0.65, OH * 0.7, 0); ro.pivot.localToWorld(tp);
      ro.top.forEach((r, i) => setRope(r, [R + 2.6 * (i ? 1 : -1), Y + 15.8, 0], [tp.x, tp.y, tp.z + (i ? 0.3 : -0.3)]));
      ro.caps.forEach((c, i) => { c.rot.rotation.y = o * 8 * (i % 2 ? 1 : -1); setRope(ro.capRopes[i], [c.x, Y + 0.9, c.z], [R + Math.sign(c.x - R || 1) * 2.6, Y + 0.9, Math.sign(c.z) * 2.6]); }); }
    // №5
    { const v = sm(q.la ?? 0); la.g.position.set(lerp(L - 20, L + 4, v), Y, 4); }
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
