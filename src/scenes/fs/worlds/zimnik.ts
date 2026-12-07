// @ts-nocheck
// Мир «Как устроен зимник» (07.12, по образцу ledokol): ледовая дорога по озеру на севере Канады, разрез по z=0.
// 1 ед. = 2 м. Фура (Super B, два танка) стоит в начале координат, мир (озеро, берега, ели) течёт навстречу: s(t) — путь.
// Лёд — сетка, привязанная к миру (колонки по x мира, шаг 0.5), прогиб считается в координатах экрана:
// чаша под фурой, на «критической» скорости — волна за фурой и перед ней, у берега — отражённая рябь (q.refl).
// Впереди — грейдер: сгребает снег с дороги, сзади поливает лёд (q.spray), лёд на срезе толстеет (слои).
// Вторая фура идёт в 120 ед. позади. q.melt — весна: снег сходит, лёд темнеет и тает.
import * as THREE from 'three';
import {makeKit, cutFace, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const A = -150, ZF = -70, ROADZ = -2.5;
// скорость по времени (абсолютное t, по озвучке): 3 ед/с; 29.9–37.9 — разгон до «скорости волны» и обратно;
// у берега — 1.5 ед/с, на суше снова 3
const vAt = (t, s) => {
  let v = 3;
  if (t > 29.9 && t < 37.9) v += 4.2 * Math.sin(Math.PI * (t - 29.9) / 8) ** 2;
  v = lerp(v, 1.5, sm((t - 43.2) / 2.2));
  if (s !== undefined) v = lerp(v, 3, sm((s - (B - 4)) / 10));
  return v;
};
const TAB = [], DT = 0.01;
export let B = 0;
{ // два прохода: сначала без берега — найти s(45), поставить берег на 13 ед. впереди, затем с ним
  let s = 0; for (let t = 0; t < 45; t += DT) s += vAt(t) * DT; B = Math.round(s + 13);
  s = 0; for (let i = 0; i <= 7000; i++) { TAB.push(s); s += vAt(i * DT, s) * DT; } }
export const sOf = (t) => { const f = Math.max(0, t) / DT, i = Math.min(TAB.length - 2, Math.floor(f)); return lerp(TAB[i], TAB[i + 1], Math.min(1, f - i)); };
const vOf = (t) => (sOf(t + 0.05) - sOf(t - 0.05)) / 0.1;

// рельеф мира: дно озера и берега (x мира)
const dOf = (x, z) => Math.min(x - A, B - x, z - ZF); // >0 — внутри озера
export function G(x, z) {
  const d = dOf(x, z);
  if (d > 0) return -Math.min(8, 1.5 + 0.28 * d) + 0.4 * vnoise(x * 0.08, 2, z * 0.08);
  const road = Math.exp(-(((z - ROADZ) / 3.2) ** 2)) * (z > -12 ? 1 : 0);
  const n = 0.5 * vnoise(x * 0.1, 5, z * 0.1) + 0.25 * Math.sin(x * 0.07 + z * 0.11);
  return 1.1 * sm(-d / 14) + (n + 1.4 * sm((-d - 8) / 30)) * sm(-d / 6) * (1 - 0.85 * road);
}

const camO = (p, l, fov = 40) => ({pos: p, look: l, fov});
export const CAMS = {
  hook: camO([15, 4.2, 12], [0.5, 0.2, -2.5]),
  hook2: camO([5, 1.0, 10.5], [0.5, -0.6, -2]),
  wide: camO([62, 16, 4.5], [6, 0, -10]),
  plow: camO([33, 3.4, 9.5], [23, 0.3, -2.5]),
  plow2: camO([28, 1.8, 10], [21.5, -0.3, -2]),
  back: camO([42, 8.5, 5], [10, 0, -5]),
  sec: camO([-2, 1.6, 20], [-2, -0.7, -2.5], 46),
  wave: camO([9, 7.5, 6], [-16, -0.5, -3]),
  wave2: camO([-9, 3.5, 22], [-9, -0.8, -3], 46),
  shore: camO([-14, 6, 9], [10, 0, -3]),
  shore2: camO([1, 3.5, 15], [7, -0.3, -2.5]),
  conv: camO([30, 10, 1.5], [-60, 0, -18]),
  spring: camO([-6, 16, 8], [-34, 0, -36]),
  end: camO([18, 4.5, 15], [3, 0.6, -3]),
  cover: camO([15, 4.0, 12], [0.5, 0.3, -2.5]),
};
// точки подписей (экран): фура, лёд на срезе, вода, грейдер, волна, берег, вторая фура
const plowX = (t) => 24 + 3 * Math.max(0, t - 26.6) ** 1.3;
export const T = {
  truck: [3.5, 2.2, -2.5], ice: [2.5, -0.35, 0], water: [-2, -3.2, 0], plow: (t) => [plowX(t), 1.2, -2.5], snow: (t) => [plowX(t) + 6, 0.5, -2.5],
  layer: [20, -0.1, 0], wave: [-12, -0.1, -1], shore: (t) => [B - sOf(t) + 1, 0.4, -2], truck2: [-50, 1.8, -2.5], bowl: [-1.6, -0.5, 0], lake: [-6, 0.2, -30],
};

export function build(scene, sky) {
  const pal = {snowB: '#f2f5f8', iceRoad: '#9cc6da', iceCut: '#a9dcef', iceCut2: '#d8f0fa', silt: '#6f6a5c', bedrock: '#555a68', frozen: '#8a7a68',
    cab: '#c8443a', tank: '#cfd3d9', tankD: '#9aa0a8', chrome: '#e3e6ea', plowY: '#e7a83a', blade: '#6b7078', mtn: '#8794aa', waterS: '#7ec4ea', headl: '#fff2c4'};
  const K = makeKit(scene, pal);
  const {add, box, cyl, blob, cloud, smoke, M} = K;
  const move = new THREE.Group(); scene.add(move);
  const KM = makeKit(move, pal); // всё, что стоит на мире, — в группе move

  // ── земля мира (дно и берега): сетка с вершинными цветами
  const X0 = -330, X1 = B + 260;
  {
    const xs = [], zs = []; for (let x = X0; x <= X1 + 1e-6; x += 1) xs.push(x);
    for (let z = 0; z >= -200 - 1e-6; z -= z > -80 ? 1 : 4) zs.push(z);
    const P = [], C = [], I = [], c = new THREE.Color(), cs = new THREE.Color('#f4f7fa'), cs2 = new THREE.Color('#d2dde9'), cb = new THREE.Color('#6f6a5c');
    for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) {
      const x = xs[i], z = zs[j], y = G(x, z); P.push(x, y, z);
      if (dOf(x, z) > 0) c.copy(cb); else c.copy(cs).lerp(cs2, 0.3 * hash3(i, j, 4) + 0.3 * sm(0.4 - y)); C.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + 1, cc = a + xs.length, d = cc + 1; I.push(a, b, cc, b, d, cc); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    const ng = g.toNonIndexed(); ng.computeVertexNormals();
    const m = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.07})); m.receiveShadow = true; move.add(m);
    // срез земли: мёрзлый грунт/ил и скала; под озером верх среза — дно
    cutFace(KM, ['frozen', 'bedrock'], (k, x) => [G(x, 0), G(x, 0) - 2.2, -26][k], X0, X1, [], -0.05, 0.5);
  }
  // ели и камни на берегах (не на дороге), дальний лес за озером
  {
    const r = rnd(11);
    for (let i = 0; i < 520; i++) {
      const far = r() < 0.55, x = far ? lerp(A - 20, B + 30, r()) : (r() < 0.5 ? lerp(X0 + 5, A - 4, r()) : lerp(B + 4, X1 - 5, r())),
        z = far ? ZF - 3 - r() * 60 : -1 - r() * 70;
      if (dOf(x, z) > -3 || (z > -9 && z < 4)) continue;
      const s = 0.9 + r() * 1.1; KM.fir(x, G(x, z) - 0.1, z, s, true);
    }
    for (let i = 0; i < 60; i++) { const x = r() < 0.5 ? lerp(A - 60, A - 3, r()) : lerp(B + 3, B + 80, r()), z = -9.5 - r() * 20;
      KM.add(blob(0.4 + r() * 0.6, 90 + i, 0.3), r() < 0.5 ? 'snow' : 'stone', x, G(x, z) + 0.1, z, {cast: false}); }
    // вешки вдоль дороги на суше и знаки у съезда
    for (const x0 of [B + 2, A - 2]) for (let k = 0; k < 6; k++) { const x = x0 + Math.sign(x0 - 0.5 * (A + B)) * k * 7, z = -6.2;
      KM.cyl(0.05, 0.05, 1.5, 'red', x, G(x, z) + 0.7, z, {seg: 5}); }
  }
  // дальние горы и холмы — неподвижны
  { const r = rnd(5); for (let i = 0; i < 26; i++) { const x = lerp(-280, 280, i / 25) + (r() - 0.5) * 14, h = 10 + r() * 16, rr = 16 + r() * 10, z = -250 - r() * 30;
      add(new THREE.ConeGeometry(rr, h, 6), 'mtn', x, h / 2 - 0.5, z, {cast: false, rot: [0, r() * 3, 0]}); add(new THREE.ConeGeometry(rr * 0.5, h * 0.5, 6), 'snow', x, h * 0.75 - 0.45, z, {cast: false, rot: [0, r() * 3, 0]}); } }
  const clouds = [cloud(sky, -70, 26, -150, 4.5, 51), cloud(sky, -15, 30, -170, 5, 52), cloud(sky, 40, 25, -140, 3.8, 53), cloud(sky, 95, 28, -160, 4.6, 54)];

  // ── лёд: окно колонок вокруг фуры (шаг 0.5 по x мира), ряды по z
  const DXI = 0.5, NCOL = 620, NI = Math.round((B - A) / DXI);
  const ZR = []; for (let z = 0; z > -9.01; z -= 0.5) ZR.push(z); for (const z of [-10, -12, -15, -19, -25, -33, -44, -56, -66, ZF - 1]) ZR.push(z);
  const NZ = ZR.length, nV = (NCOL - 1) * (NZ - 1) * 6;
  const iPos = new Float32Array(nV * 3), iCol = new Float32Array(nV * 3);
  const ig = new THREE.BufferGeometry(); ig.setAttribute('position', new THREE.BufferAttribute(iPos, 3)); ig.setAttribute('color', new THREE.BufferAttribute(iCol, 3));
  const im = new THREE.Mesh(ig, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 0.55, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.06}));
  im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
  // срез льда (z=0): два слоя — природный снизу, намороженный сверху
  const fPos = new Float32Array((NCOL - 1) * 12 * 3), fCol = new Float32Array((NCOL - 1) * 12 * 3);
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fPos, 3)); fg.setAttribute('color', new THREE.BufferAttribute(fCol, 3));
  const fm = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 0.4, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.1})); fm.frustumCulled = false; scene.add(fm);
  // вода на срезе: от дна до низа льда
  const WPos = new Float32Array((NCOL - 1) * 6 * 3), WCol = new Float32Array((NCOL - 1) * 6 * 3);
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(WPos, 3)); wg.setAttribute('color', new THREE.BufferAttribute(WCol, 3));
  const wm = new THREE.Mesh(wg, new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: 0.62, depthWrite: false})); wm.renderOrder = 6; wm.frustumCulled = false; scene.add(wm);
  const cRoad = new THREE.Color('#9cc6da'), cRoad2 = new THREE.Color('#86b4cc'), cWet = new THREE.Color('#5f9fc4'), cSnow = new THREE.Color('#f3f6f9'), cSnow2 = new THREE.Color('#dbe4ee'),
    cMelt = new THREE.Color('#4f8fb8'), cI1 = new THREE.Color('#8fcbe3'), cI2 = new THREE.Color('#d2eef9'), cWt = new THREE.Color('#7cc0e0'), cWb = new THREE.Color('#163e66'), cc = new THREE.Color();

  // ── фура: тягач + два танка (Super B), локально нос смотрит в +x
  const truck = (parent) => {
    const g = new THREE.Group(); parent.add(g); const o = (x) => ({parent: g, r: x ?? 0.06});
    const wheels = [];
    // рама и колёса
    box(15.2, 0.22, 0.9, 'tyre', -1.4, 0.55, 0, o(0.03));
    for (const x of [5.3, 3.0, 2.3, -0.9, -1.6, -2.3, -5.6, -6.3, -7.0]) for (const zz of [-0.52, 0.52]) {
      const w = cyl(0.3, 0.3, 0.28, 'tyre', x, 0.3, zz, {parent: g, seg: 12, rot: [Math.PI / 2, 0, 0]}); wheels.push(w);
      cyl(0.15, 0.15, 0.3, 'chrome', x, 0.3, zz, {parent: g, seg: 8, rot: [Math.PI / 2, 0, 0], cast: false}); }
    // тягач: капот, кабина, спальник, трубы
    box(1.5, 0.75, 1.15, 'cab', 5.45, 1.05, 0, o(0.12)); box(0.12, 0.55, 0.9, 'chrome', 6.24, 1.0, 0, o(0.03));
    box(1.5, 1.35, 1.25, 'cab', 4.0, 1.42, 0, o(0.1)); box(1.1, 1.15, 1.22, 'cab', 2.85, 1.32, 0, o(0.08));
    box(0.08, 0.5, 1.05, 'glassDark', 4.78, 1.75, 0, o(0.02)); for (const zz of [-0.63, 0.63]) box(0.7, 0.42, 0.04, 'glassDark', 4.1, 1.75, zz, o(0.02));
    for (const zz of [-0.45, 0.45]) { cyl(0.06, 0.06, 1.6, 'chrome', 3.35, 2.2, zz, {parent: g, seg: 8}); add(new THREE.SphereGeometry(0.09, 8, 6), 'headl', 6.28, 0.95, zz * 1.05, {parent: g, mat: {emissive: true, ei: 0.8}, cast: false}); }
    box(0.9, 0.08, 1.3, 'cab', 4.0, 2.12, 0, o(0.03)); for (const zz of [-0.4, -0.13, 0.13, 0.4]) box(0.1, 0.07, 0.08, 'jarA', 4.4, 2.2, zz, o(0.02));
    // танки
    for (const [x0, L] of [[-3.0, 5.4], [-8.6, 5.3]]) {
      cyl(0.62, 0.62, L, 'tank', x0 + L / 2, 1.35, 0, {parent: g, seg: 16, rot: [0, 0, Math.PI / 2]});
      for (const xe of [x0, x0 + L]) add(new THREE.SphereGeometry(0.62, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.28, 1), 'tank', xe, 1.35, 0, {parent: g, rot: [0, 0, xe === x0 ? Math.PI / 2 : -Math.PI / 2]});
      for (let k = 1; k < 4; k++) cyl(0.635, 0.635, 0.08, 'tankD', x0 + k * L / 4, 1.35, 0, {parent: g, seg: 16, rot: [0, 0, Math.PI / 2]});
      box(L * 0.7, 0.06, 0.34, 'tankD', x0 + L / 2, 2.0, 0, o(0.02)); for (let k = 0; k < 3; k++) cyl(0.14, 0.14, 0.12, 'tankD', x0 + L * (0.25 + 0.25 * k), 2.0, 0, {parent: g, seg: 10});
      box(L * 0.92, 0.18, 0.04, 'red', x0 + L / 2, 0.98, 0.6, o(0.02)); }
    return {g, wheels};
  };
  const T1 = truck(scene), T2 = truck(scene);
  const exhaust = smoke(3.35, 3.05, -2.05, 5, 0.3);

  // ── грейдер впереди: отвал, кабина, сзади бочка с поливом
  const plow = new THREE.Group(); scene.add(plow); { const o = {parent: plow, r: 0.06};
    box(4.6, 0.5, 1.2, 'plowY', 0, 0.85, 0, o); box(1.3, 1.1, 1.15, 'plowY', 1.0, 1.65, 0, o); box(0.05, 0.6, 0.95, 'glassDark', 1.68, 1.75, 0, {parent: plow, r: 0.02});
    box(0.2, 0.75, 2.6, 'blade', 2.85, 0.45, 0.35, {parent: plow, r: 0.04, rot: [0, 0.45, 0]});
    cyl(0.5, 0.5, 1.6, 'waterS', -1.3, 1.45, 0, {parent: plow, seg: 12, rot: [0, 0, Math.PI / 2]}); cyl(0.05, 0.05, 1.0, 'metal', -2.3, 0.7, 0, {parent: plow, seg: 6, rot: [Math.PI / 2, 0, 0]});
    for (const x of [1.7, -0.8, -1.9]) for (const zz of [-0.55, 0.55]) cyl(0.33, 0.33, 0.3, 'tyre', x, 0.33, zz, {parent: plow, seg: 12, rot: [Math.PI / 2, 0, 0]});
    cyl(0.12, 0.12, 0.12, 'lamp', 1.0, 2.26, 0, {parent: plow, seg: 8, mat: {emissive: true, ei: 1}}); }
  const plowSnow = [], spray = [];
  for (let i = 0; i < 10; i++) plowSnow.push(add(blob(0.28, 200 + i, 0.3), 'snow', 0, 0, 0, {cast: false}));
  for (let i = 0; i < 36; i++) spray.push(add(blob(0.06, 300 + i, 0.2, 1.3, 1, 1, 1, 0), 'waterS', 0, 0, 0, {cast: false, recv: false}));

  // прогиб льда в координатах экрана: чаша под фурой, волна на «скорости волны», рябь у берега
  let crit = 0, refl = 0, tt = 0, Bs = 0, As = 0;
  const wOf = (x, z) => {
    const gz = Math.exp(-(((z - ROADZ) / 4.5) ** 2)), ax = (x2) => Math.exp(-((x2 / 9) ** 2));
    let w = -0.3 * ax(x) - 0.22 * ax(x + 50);
    if (crit > 0.001) w += -0.6 * crit * Math.exp(-Math.max(0, -x) / 26 - Math.max(0, x) / 10) * Math.cos(0.75 * x);
    if (refl > 0.001 && x < Bs) { const dd = Bs - x; w += 0.32 * refl * Math.exp(-dd / 12) * Math.sin(0.75 * dd - 5 * tt) * sm(dd / 1.5); }
    return w * gz * sm((Bs - x) / 2) * sm((x - As) / 2);
  };

  const animate = (q) => {
    const t = q.t ?? 0; tt = t; const s = q.s ?? sOf(t), v = vOf(t), melt = q.melt ?? 0;
    crit = sm((v - 3.4) / 3.2); refl = q.refl ?? 0; Bs = B - s; As = A - s;
    move.position.x = -s;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 - t * (0.3 + 0.05 * i); });
    const th = q.th ?? 0.45; // толщина льда (ед.)
    // лёд: колонки мира i0..i0+NCOL-1
    const i0 = Math.max(0, Math.min(NI - NCOL + 1, Math.floor((s - 150 - A) / DXI)));
    const ice = (i, j) => { const xw = A + i * DXI, x = xw - s, z = ZR[j];
      const bank = Math.exp(-(((z + 6.3) / 0.9) ** 2)) * (0.55 + 0.35 * vnoise(xw * 0.3, 1, 3)), cover = sm((-z - 5.2) / 1.2);
      const pr = plowX(t), unplowed = z > -5.4 && z < -0.25 && x > pr + 2.4 ? 1 : 0;
      let h = 0.07 + (1 - melt) * (bank + cover * (0.1 + 0.08 * vnoise(xw * 0.15, 2, z * 0.2)) + unplowed * 0.22 * sm((x - pr - 2.4) / 1.5));
      if (melt > 0) h -= 0.05 * melt;
      return [x, h + wOf(x, z), z, bank, cover, unplowed]; };
    let o = 0;
    const put = (p, k) => { iPos[o] = p[0]; iPos[o + 1] = p[1]; iPos[o + 2] = p[2]; iCol[o] = k.r; iCol[o + 1] = k.g; iCol[o + 2] = k.b; o += 3; };
    const colOf = (p, i, j) => { const xw = A + i * DXI, pr = plowX(t);
      if (p[3] > 0.25 || p[4] > 0.5 || p[5]) cc.copy(cSnow).lerp(cSnow2, 0.5 * hash3(i, j, 7)); else { cc.copy(cRoad).lerp(cRoad2, hash3(Math.floor(xw * 0.7), j, 3) * 0.6);
        const wet = (q.spray ?? 0) * sm((p[0] - pr + 14) / 5) * (p[0] < pr - 0.5 ? 1 : 0); cc.lerp(cWet, wet * 0.8); }
      return cc.lerp(cMelt, melt * (0.6 + 0.3 * hash3(i, j, 9))); };
    for (let c = 0; c < NCOL - 1; c++) { const i = i0 + c;
      for (let j = 0; j < NZ - 1; j++) {
        if (i + 1 > NI) { for (let k = 0; k < 6; k++) put([0, -50, 0], cc); continue; }
        const a = ice(i, j), b = ice(i + 1, j), d = ice(i, j + 1), e = ice(i + 1, j + 1), k1 = colOf(a, i, j).clone();
        put(a, k1); put(b, k1); put(d, k1); put(b, k1); put(e, k1); put(d, k1); } }
    ig.attributes.position.needsUpdate = true; ig.attributes.color.needsUpdate = true; ig.computeVertexNormals();
    // срез льда и вода
    let of = 0, ow = 0; const ex = 0.45 * (1 - melt), thE = th * (1 - melt * 0.85);
    const fput = (x, y, k) => { fPos[of] = x; fPos[of + 1] = y; fPos[of + 2] = 0.01; fCol[of] = k.r; fCol[of + 1] = k.g; fCol[of + 2] = k.b; of += 3; };
    const wput = (x, y) => { WPos[ow] = x; WPos[ow + 1] = y; WPos[ow + 2] = -0.02; cc.copy(cWb).lerp(cWt, Math.max(0, Math.min(1, 1 + y / 8)) ** 1.3); WCol[ow] = cc.r; WCol[ow + 1] = cc.g; WCol[ow + 2] = cc.b; ow += 3; };
    for (let c = 0; c < NCOL - 1; c++) { const i = i0 + c;
      if (i + 1 > NI) { for (let k = 0; k < 12; k++) fput(0, -50, cI1); for (let k = 0; k < 6; k++) wput(0, -50); continue; }
      const xa = A + i * DXI - s, xb = xa + DXI, ta = 0.07 + wOf(xa, 0), tb = 0.07 + wOf(xb, 0), ma = ta - Math.max(0, thE - ex), mb = tb - Math.max(0, thE - ex), ba = ta - thE, bb = tb - thE;
      const k1 = cc.copy(cI2).lerp(cMelt, melt * 0.5).clone(), k2 = cc.copy(cI1).lerp(cMelt, melt * 0.5).clone();
      fput(xa, ma, k1); fput(xb, mb, k1); fput(xb, tb, k1); fput(xa, ma, k1); fput(xb, tb, k1); fput(xa, ta, k1);
      fput(xa, ba, k2); fput(xb, bb, k2); fput(xb, mb, k2); fput(xa, ba, k2); fput(xb, mb, k2); fput(xa, ma, k2);
      const ga = Math.min(G(xa + s, 0), ba - 0.01), gb = Math.min(G(xb + s, 0), bb - 0.01);
      wput(xa, ga); wput(xb, gb); wput(xb, bb); wput(xa, ga); wput(xb, bb); wput(xa, ba); }
    fg.attributes.position.needsUpdate = true; fg.attributes.color.needsUpdate = true; fg.computeVertexNormals();
    wg.attributes.position.needsUpdate = true; wg.attributes.color.needsUpdate = true;
    // высота дороги под точкой x экрана: лёд или суша
    const roadY = (x) => { const xw = x + s; return xw > A && xw < B ? 0.07 + wOf(x, ROADZ) : G(xw, ROADZ) + 0.02; };
    const place = (T, xc) => { const yf = roadY(xc + 5.3), yr = roadY(xc - 6.3), ym = roadY(xc - 1.6);
      const al = Math.atan2(yf - yr, 11.6); T.g.position.set(xc, Math.max(ym, (yf + yr) / 2) - 0.02, ROADZ); T.g.rotation.z = al;
      T.wheels.forEach((w) => (w.rotation.y = -s / 0.3)); };
    place(T1, 0); place(T2, -50);
    exhaust(t, 1);
    // грейдер, снег с отвала, полив
    const px = plowX(t), py = roadY(px + 0.5); plow.position.set(px, py, ROADZ); plow.rotation.z = Math.atan2(roadY(px + 2) - roadY(px - 2), 4); plow.visible = px < Bs + 60;
    plowSnow.forEach((m, i) => { const u = ((t * 0.9 + i / plowSnow.length) % 1); m.position.set(px + 3.0 - u * (0.8 + hash3(i, 3, 3)), py + 0.4 + (1 + hash3(i, 4, 4)) * u * (1 - u) * 2, ROADZ - 1.3 - u * (1.6 + 1.6 * hash3(i, 5, 5))); m.scale.setScalar(0.6 + 0.6 * (1 - u)); m.visible = px < 160; });
    const sp = q.spray ?? 0; spray.forEach((m, i) => { const u = ((t * 0.6 + i / spray.length) % 1); const ph = hash3(i, 1, 1), sz = (hash3(i, 2, 1) - 0.5) * 2.6; m.position.set(px - 2.4 - u * (1.2 + ph), py + 0.7 + 0.5 * u - 1.2 * u * u, ROADZ + sz * u);
      m.scale.setScalar(Math.max(0.01, sp * (0.7 + 0.6 * u))); m.visible = sp > 0.02; });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
